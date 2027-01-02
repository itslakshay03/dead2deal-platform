import { offerRepository } from '../repositories/offerRepository.js';
import { formatINR } from '../utils/money.js';
import { rfqRepository } from '../repositories/rfqRepository.js';
import { notificationRepository } from '../repositories/notificationRepository.js';
import { offerSchema, counterOfferSchema } from '../validators/marketplaceValidators.js';
import { checkContactGuard } from '../utils/contactGuard.js';
import { canRespondToOffer, offerStatusAllowsResponse } from '../utils/negotiationRules.js';
import { toPublicProduct } from '../utils/publicProduct.js';
import { qtyWithUnit } from '../utils/plural.js';


/**
 * An offer as a party may read it: the listing behind the RFQ reduced to its public shape, so the
 * seller's floor price and internal notes never travel to the buyer.
 */
function publicOffer(offer) {
  if (!offer) return offer;
  const rfq = offer.rfq
    ? { ...offer.rfq, inventoryItem: toPublicProduct(offer.rfq.inventoryItem) }
    : offer.rfq;
  return { ...offer, rfq };
}

function normalizeOfferMoney(offer) {
  return offer ? { ...offer, amount: Number(offer.amount) } : offer;
}

export async function getOffers(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    // Everything the caller may see, filtered and counted by the database. The old version
    // fetched a page first and filtered afterwards, so `total` counted the page and a user with
    // more than a page of offers lost their own rows from page one.
    let userRfqIds = null;
    if (req.user.role !== 'ADMIN') {
      userRfqIds = await rfqRepository.findIds({
        buyerId: req.user.role === 'BUYER' ? req.user.id : undefined,
        sellerId: req.user.role === 'SELLER' ? req.user.id : undefined,
      });
    }

    const { offers: visibleOffers, total } = await offerRepository.findMany({
      rfqId: req.query.rfqId,
      rfqIds: userRfqIds || undefined,
      visibleToUserId: userRfqIds ? req.user.id : undefined,
      status: req.query.status,
      skip,
      limit,
    });

    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      offers: visibleOffers.map((offer) => normalizeOfferMoney(publicOffer(offer))),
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
    const offer = await offerRepository.findById(id, { includeRelations: true, withContact: req.user.role === 'ADMIN' });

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
      offer: normalizeOfferMoney(publicOffer(offer)),
    });
  } catch (err) {
    next(err);
  }
}

export async function createOffer(req, res, next) {
  try {
    const validatedData = offerSchema.parse(req.body);
    // The relations travel with the RFQ so the notice can name the listing it is about.
    const rfq = await rfqRepository.findById(validatedData.rfqId, { includeRelations: true });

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

    // Quoting a listing that is no longer on the market is a dead end: the accept path refuses
    // it, so the buyer would receive a quote nobody can act on.
    if (rfq.inventoryItem && rfq.inventoryItem.status !== 'ACTIVE') {
      return res.status(409).json({
        success: false,
        message: 'This listing is no longer available for ordering.',
      });
    }

    // A quote for more units than the listing holds can never be honoured: accepting it fails the
    // stock reservation. The seller is told now, with the number that is actually available, rather
    // than after the buyer has agreed to it. Accepting still re-checks stock, because a listing can
    // shrink between the quote and the acceptance.
    const availableUnits = Number(rfq.inventoryItem?.quantity ?? 0);
    if (Number(validatedData.quantity) > availableUnits) {
      return res.status(400).json({
        success: false,
        message: `Only ${availableUnits} unit${availableUnits === 1 ? '' : 's'} available, this offer is for ${validatedData.quantity}.`,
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
      // "for your RFQ" told the seller nothing: the bell has to say which listing and how many.
      message: `An offer of ${formatINR(validatedData.amount)} per ${String(rfq.inventoryItem?.unit || 'unit').toLowerCase()} for ${qtyWithUnit(rfq.inventoryItem?.unit, validatedData.quantity)} of "${rfq.inventoryItem?.title || rfq.inventoryItem?.productName || 'your listing'}" was submitted.`,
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

    const offer = await offerRepository.findById(id, { includeRelations: true, withContact: req.user.role === 'ADMIN' });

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

    if (req.user.role !== 'ADMIN' && !canRespondToOffer(offer, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot counter your own offer. The other party counters it.',
      });
    }
    if (!offerStatusAllowsResponse(offer.status)) {
      return res.status(409).json({
        success: false,
        message: `This offer is ${String(offer.status).toLowerCase()} and can no longer be countered.`,
      });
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
        message: `${actor === 'seller' ? 'Seller' : 'Buyer'} proposed ${formatINR(validatedData.price)} per unit.`,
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
    // A non-string (an object from a client that posts the whole form) used to be stringified
    // into the literal "[object Object]" on the order, which then could not be shipped.
    const rawAddress = req.body?.shippingAddress;
    if (rawAddress !== undefined && rawAddress !== null && typeof rawAddress !== 'string') {
      return res.status(422).json({
        success: false,
        message: 'Send the delivery address as text, not as an object: a street address, city and state on one line.',
      });
    }
    const shippingAddress = String(rawAddress || '').trim();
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
    const offer = await offerRepository.findById(id, { includeRelations: true, withContact: req.user.role === 'ADMIN' });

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

    if (req.user.role !== 'ADMIN' && !canRespondToOffer(offer, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot reject your own offer. The other party accepts or rejects it.',
      });
    }
    // An accepted offer already became an order; rejecting it would leave the order standing
    // with no accepted negotiation behind it.
    if (!offerStatusAllowsResponse(offer.status)) {
      return res.status(409).json({
        success: false,
        message: `This offer is ${String(offer.status).toLowerCase()} and can no longer be rejected.`,
      });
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
