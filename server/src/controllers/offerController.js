import { offerRepository } from '../repositories/offerRepository.js';
import { rfqRepository } from '../repositories/rfqRepository.js';
import { notificationRepository } from '../repositories/notificationRepository.js';
import { offerSchema, counterOfferSchema } from '../validators/marketplaceValidators.js';
import { checkContactGuard } from '../utils/contactGuard.js';

function normalizeOfferMoney(offer) {
  return offer ? { ...offer, amount: Number(offer.amount) } : offer;
}

export async function getOffers(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    let userRfqIds = null;
    if (req.user.role !== 'ADMIN') {
      const { rfqs: userRfqs } = await rfqRepository.findMany({
        buyerId: req.user.role === 'BUYER' ? req.user.id : undefined,
        sellerId: req.user.role === 'SELLER' ? req.user.id : undefined,
        limit: 100,
      });
      userRfqIds = userRfqs.map((r) => r.id);
    }

    const { offers: allOffers } = await offerRepository.findMany({
      rfqId: req.query.rfqId,
      status: req.query.status,
      skip,
      limit,
    });

    // Filter to only offers the authenticated user has rights to
    let visibleOffers = allOffers;
    if (userRfqIds !== null) {
      visibleOffers = allOffers.filter(
        (o) => userRfqIds.includes(o.rfqId) || o.senderId === req.user.id
      );
    }

    const total = visibleOffers.length;
    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      offers: visibleOffers.map(normalizeOfferMoney),
      total,
      page,
      limit,
      totalPages,
    });
  } catch (err) {
    next(err);
  }
}

export async function getOfferById(req, res, next) {
  try {
    const { id } = req.params;
    const offer = await offerRepository.findById(id, { includeRelations: true });

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found.',
      });
    }

    const rfq = offer.rfq;
    const isAuthorized =
      req.user.role === 'ADMIN' ||
      offer.senderId === req.user.id ||
      (rfq && (rfq.buyerId === req.user.id || rfq.sellerId === req.user.id));

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to view this offer.',
      });
    }

    res.status(200).json({
      success: true,
      offer: normalizeOfferMoney(offer),
    });
  } catch (err) {
    next(err);
  }
}

export async function createOffer(req, res, next) {
  try {
    const validatedData = offerSchema.parse(req.body);
    const rfq = await rfqRepository.findById(validatedData.rfqId, { includeRelations: false });

    if (!rfq) {
      return res.status(404).json({
        success: false,
        message: 'Associated RFQ not found.',
      });
    }

    // Party check: only seller or buyer of this RFQ can make offers
    const isParty =
      req.user.role === 'ADMIN' ||
      rfq.sellerId === req.user.id ||
      rfq.buyerId === req.user.id;

    if (!isParty) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You are not a party to this RFQ transaction.',
      });
    }

    // Anti-circumvention: ADMIN is exempt; all other roles must keep
    // communication within the platform.
    if (req.user.role !== 'ADMIN' && validatedData.message) {
      const guard = checkContactGuard(validatedData.message);
      if (guard.blocked) {
        return res.status(400).json({
          success: false,
          message: guard.reason,
        });
      }
    }

    const newOffer = await offerRepository.create({
      rfqId: rfq.id,
      senderId: req.user.id,
      amount: validatedData.amount,
      quantity: validatedData.quantity,
      message: validatedData.message || '',
      status: 'SUBMITTED',
      actor: req.user.role === 'SELLER' ? 'seller' : 'buyer',
    });

    // Update RFQ status to NEGOTIATING
    await rfqRepository.updateStatus(rfq.id, 'NEGOTIATING');

    // Notify recipient
    const recipientId = req.user.id === rfq.sellerId ? rfq.buyerId : rfq.sellerId;
    await notificationRepository.create({
      userId: recipientId,
      type: 'OFFER_RECEIVED',
      title: 'New Price Offer Received',
      message: `An offer of ₹${validatedData.amount} per unit was submitted for your RFQ.`,
    }).catch(() => null);

    res.status(201).json({
      success: true,
      message: 'Offer submitted successfully.',
      offer: normalizeOfferMoney(newOffer),
    });
  } catch (err) {
    next(err);
  }
}

export async function counterOffer(req, res, next) {
  try {
    const { id } = req.params;
    const validatedData = counterOfferSchema.parse(req.body);

    const offer = await offerRepository.findById(id, { includeRelations: true });

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found.' });
    }

    const rfq = offer.rfq;
    const isParty =
      req.user.role === 'ADMIN' ||
      (rfq && (rfq.buyerId === req.user.id || rfq.sellerId === req.user.id));

    if (!isParty) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You are not a party to this negotiation.',
      });
    }

    // Anti-circumvention: ADMIN is exempt; all other roles must keep
    // communication within the platform.
    if (req.user.role !== 'ADMIN' && validatedData.message) {
      const guard = checkContactGuard(validatedData.message);
      if (guard.blocked) {
        return res.status(400).json({
          success: false,
          message: guard.reason,
        });
      }
    }

    const actor = req.user.role === 'SELLER' ? 'seller' : 'buyer';
    const newHistoryItem = {
      id: `h-${Date.now()}`,
      actor,
      price: validatedData.price,
      quantity: validatedData.quantity || offer.quantity,
      message: validatedData.message || '',
      timestamp: new Date().toISOString(),
    };

    const currentHistory = Array.isArray(offer.history) ? offer.history : [];
    const updatedHistory = [...currentHistory, newHistoryItem];

    const updated = await offerRepository.counterOffer(id, {
      price: validatedData.price,
      quantity: validatedData.quantity || offer.quantity,
      senderId: req.user.id,
      actor,
      history: updatedHistory,
    });

    const recipientId = rfq ? (req.user.id === rfq.sellerId ? rfq.buyerId : rfq.sellerId) : null;
    if (recipientId) {
      await notificationRepository.create({
        userId: recipientId,
        type: 'COUNTER_OFFER_RECEIVED',
        title: 'Counter-Offer Received',
        message: `${actor === 'seller' ? 'Seller' : 'Buyer'} proposed ₹${validatedData.price}/unit.`,
      }).catch(() => null);
    }

    res.status(200).json({
      success: true,
      message: 'Counter-offer submitted.',
      offer: normalizeOfferMoney(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function acceptOffer(req, res, next) {
  try {
    const { id } = req.params;

    // An order needs somewhere to go. Accepting used to write an empty address, which nobody
    // can dispatch against, so the address is required here and carried into the order.
    const shippingAddress = String(req.body?.shippingAddress || '').trim();
    if (shippingAddress.length < 10) {
      return res.status(422).json({
        success: false,
        message: 'A delivery address is required to accept an offer: add the full address the goods should be delivered to.',
      });
    }

    // Use transactional offer acceptance that creates order atomically and prevents duplicates
    const { offer, order } = await offerRepository.acceptOfferWithOrderTransaction({
      offerId: id,
      userId: req.user.id,
      role: req.user.role,
      shippingAddress,
    });

    res.status(200).json({
      success: true,
      message: 'Offer accepted successfully.',
      offer: normalizeOfferMoney(offer),
      order,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
}

export async function rejectOffer(req, res, next) {
  try {
    const { id } = req.params;
    const offer = await offerRepository.findById(id, { includeRelations: true });

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found.' });
    }

    const rfq = offer.rfq;
    const isParty =
      req.user.role === 'ADMIN' ||
      (rfq && (rfq.buyerId === req.user.id || rfq.sellerId === req.user.id));

    if (!isParty) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    const updated = await offerRepository.updateStatus(id, 'REJECTED');

    if (rfq) {
      await rfqRepository.updateStatus(rfq.id, 'REJECTED');
    }

    res.status(200).json({
      success: true,
      message: 'Offer rejected.',
      offer: normalizeOfferMoney(updated),
    });
  } catch (err) {
    next(err);
  }
}
