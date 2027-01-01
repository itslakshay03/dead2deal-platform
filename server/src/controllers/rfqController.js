import { rfqRepository } from '../repositories/rfqRepository.js';
import { RFQ_STATUSES, canTransitionRFQ } from '../utils/negotiationRules.js';
import { toPublicProduct } from '../utils/publicProduct.js';
import { inventoryRepository } from '../repositories/inventoryRepository.js';
import { notificationRepository } from '../repositories/notificationRepository.js';
import { rfqSchema } from '../validators/marketplaceValidators.js';
import { qtyWithUnit } from '../utils/plural.js';

export async function createRFQ(req, res, next) {
  try {
    // Strip any direct contact fields the client may have sent — contact
    // information is sourced exclusively from the authenticated user account
    // and must never be passed through buyer/seller communication fields.
    // eslint-disable-next-line no-unused-vars
    const { email, phone, contactEmail, contactPhone, ...safeBody } = req.body;

    const validatedData = rfqSchema.parse(safeBody);

    const item = await inventoryRepository.findById(validatedData.inventoryItemId, { includeSeller: false });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Product/inventory item not found.',
      });
    }

    // A request for a listing that is not on the market is a purchase waiting to happen: the
    // seller can accept it later and an order gets created on a draft, a paused or a sold-out
    // listing. The direct order path already refuses this; the RFQ path has to agree with it.
    if (item.status !== 'ACTIVE') {
      return res.status(409).json({
        success: false,
        message: 'This listing is no longer available for ordering.',
      });
    }

    if (item.sellerId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot submit an RFQ for your own listed inventory.',
      });
    }

    const newRfq = await rfqRepository.create({
      buyerId: req.user.id,
      sellerId: item.sellerId,
      inventoryItemId: item.id,
      quantity: validatedData.quantity,
      requestedPrice: validatedData.requestedPrice || validatedData.targetPrice || item.unitPrice,
      message: validatedData.message || '',
      notes: validatedData.notes || '',
      status: 'SUBMITTED',
    });

    // Notify seller of incoming RFQ
    await notificationRepository.create({
      userId: item.sellerId,
      type: 'RFQ_RECEIVED',
      title: 'New RFQ Received',
      message: `A buyer submitted an RFQ for ${qtyWithUnit(item.unit, validatedData.quantity)} of "${item.title || item.productName}".`,
    }).catch(() => null);

    res.status(201).json({
      success: true,
      message: 'RFQ submitted successfully.',
      rfq: newRfq,
    });
  } catch (err) {
    next(err);
  }
}

export async function getRFQs(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    let buyerId = undefined;
    let sellerId = undefined;

    if (req.user.role === 'BUYER') {
      buyerId = req.user.id;
    } else if (req.user.role === 'SELLER') {
      sellerId = req.user.id;
    } else if (req.user.role === 'ADMIN') {
      if (req.query.buyerId) buyerId = req.query.buyerId;
      if (req.query.sellerId) sellerId = req.query.sellerId;
    }

    const { rfqs, total } = await rfqRepository.findMany({ withContact: req.user.role === 'ADMIN',
      buyerId,
      sellerId,
      status: req.query.status,
      skip,
      limit,
    });

    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      rfqs,
      total,
      page,
      limit,
      totalPages,
    });
  } catch (err) {
    next(err);
  }
}

export async function getRFQById(req, res, next) {
  try {
    const { id } = req.params;
    const rfq = await rfqRepository.findById(id, { includeRelations: true, withContact: req.user.role === 'ADMIN' });

    if (!rfq) {
      return res.status(404).json({
        success: false,
        message: 'RFQ not found.',
      });
    }

    // Party authorization: Only participating buyer, seller, or ADMIN can view
    const isAuthorized =
      req.user.role === 'ADMIN' ||
      rfq.buyerId === req.user.id ||
      rfq.sellerId === req.user.id;

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to view this RFQ.',
      });
    }

    res.status(200).json({
      success: true,
      // The listing on an RFQ is public data: the seller's floor price and internal notes stay off
      // a screen the buyer reads.
      rfq: { ...rfq, inventoryItem: toPublicProduct(rfq.inventoryItem) },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Accept an RFQ as submitted and create the order.
 *
 * The seller (or an admin) accepts the buyer's terms; the buyer cannot accept their own request
 * and is pointed at the seller's offer instead. The order, the stock movement and the status
 * change happen in one transaction, and a repeat call returns the same order.
 */
export async function acceptRFQ(req, res, next) {
  try {
    // Same guard as accepting an offer: an object here became the string "[object Object]" on the
    // order, and the order could not be shipped.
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
        message: 'A delivery address is required to accept this request: add the full address the goods should be delivered to.',
      });
    }

    const result = await rfqRepository.acceptRFQWithOrderTransaction({
      rfqId: req.params.id,
      userId: req.user.id,
      role: req.user.role,
      shippingAddress,
    });

    res.status(200).json({
      success: true,
      message: result.alreadyProcessed ? 'This request was already accepted; here is its order.' : 'Request accepted and order created.',
      rfq: result.rfq,
      offer: result.offer,
      order: result.order,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message, offerId: err.offerId || null });
    }
    next(err);
  }
}

export async function updateRFQStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const rfq = await rfqRepository.findById(id, { includeRelations: false });
    if (!rfq) {
      return res.status(404).json({ success: false, message: 'RFQ not found.' });
    }

    const isAuthorized =
      req.user.role === 'ADMIN' ||
      rfq.buyerId === req.user.id ||
      rfq.sellerId === req.user.id;

    if (!isAuthorized) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    // Any string used to be written straight to the row: an invalid one reached the database and
    // came back as a 500, and a valid-looking one skipped the states a request has to pass
    // through (a buyer could mark their own RFQ accepted without an order existing).
    const next = String(status || '').toUpperCase();
    if (!RFQ_STATUSES.includes(next)) {
      return res.status(400).json({
        success: false,
        message: `Unknown RFQ status. Use one of: ${RFQ_STATUSES.join(', ')}.`,
      });
    }
    if (['ACCEPTED', 'REJECTED'].includes(next)) {
      return res.status(409).json({
        success: false,
        message: 'An RFQ is accepted or rejected by accepting or rejecting an offer, so an order exists behind it.',
      });
    }
    if (!canTransitionRFQ(req.user.role, rfq.status, next)) {
      return res.status(409).json({
        success: false,
        message: `An RFQ that is ${String(rfq.status).toLowerCase()} cannot be moved to ${next.toLowerCase()}.`,
      });
    }

    const updated = await rfqRepository.updateStatus(id, next);

    res.status(200).json({
      success: true,
      message: `RFQ status updated to ${next}.`,
      rfq: updated,
    });
  } catch (err) {
    next(err);
  }
}
