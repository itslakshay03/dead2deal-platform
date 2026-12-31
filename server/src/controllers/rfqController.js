import { rfqRepository } from '../repositories/rfqRepository.js';
import { inventoryRepository } from '../repositories/inventoryRepository.js';
import { notificationRepository } from '../repositories/notificationRepository.js';
import { rfqSchema } from '../validators/marketplaceValidators.js';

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
      message: `A buyer submitted an RFQ for ${validatedData.quantity} units of "${item.title || item.productName}".`,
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

    const { rfqs, total } = await rfqRepository.findMany({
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
    const rfq = await rfqRepository.findById(id, { includeRelations: true });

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
      rfq,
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
    const shippingAddress = String(req.body?.shippingAddress || '').trim();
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

    const updated = await rfqRepository.updateStatus(id, status);

    res.status(200).json({
      success: true,
      message: `RFQ status updated to ${status}.`,
      rfq: updated,
    });
  } catch (err) {
    next(err);
  }
}
