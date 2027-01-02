import { db } from '../config/db.js';
import { orderRepository, listStatusEvents } from '../repositories/orderRepository.js';
import { notificationRepository } from '../repositories/notificationRepository.js';

// The status codes are the platform's; these are the words a buyer or seller reads.
const ORDER_STATUS_LABEL = {
  PROCESSING: 'Processing',
  CONFIRMED: 'Confirmed',
  SHIPPED: 'Shipped',
  IN_TRANSIT: 'In transit',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

// What a timeline entry says for a move that carried no tracking. The raw enum was written into the
// note, so the history under "In transit" read "IN_TRANSIT" - a code, not something a person says.
const STATUS_NOTE = {
  PROCESSING: 'Marked processing',
  CONFIRMED: 'Marked confirmed',
  SHIPPED: 'Marked shipped',
  IN_TRANSIT: 'Marked in transit',
  DELIVERED: 'Marked delivered',
  COMPLETED: 'Marked completed',
  CANCELLED: 'Marked cancelled',
};
import { orderSchema, orderStatusSchema, orderBuyerGstinSchema } from '../validators/marketplaceValidators.js';
import { priceBreakdownFor } from '../utils/orderPricing.js';
import { toPublicProduct } from '../utils/publicProduct.js';
import { taxContextFor } from '../services/taxContext.js';
import { resolveSupplierState, resolvePlaceOfSupply } from '../utils/gstStates.js';
import { simplePdf } from '../utils/pdf.js';
import { platformConfig } from '../config/payments.js';
import { qtyWithUnit } from '../utils/plural.js';

/**
 * The CGST/SGST/IGST split an invoice should show for an order.
 *
 * Which tax applies is decided by two states and nothing else: the SUPPLIER's state against the
 * PLACE OF SUPPLY. The place of supply for goods is the delivery address state. The supplier's
 * state comes from the first of these that resolves: the GSTIN's state code, the company's typed
 * state, the state of the seller's own listing on the order, or a stored supplier state. A seller
 * with no GSTIN is normal here while KYC is pending, and dropping their tax line off an invoice is
 * worse than showing one whose basis is unverified, so a split that was charged is never removed.
 *
 * Three cases:
 *  - the two states resolve and agree with the stored split (or there is no stored split): the
 *    split is computed, and flagged derived when it did not come from the order;
 *  - the two states resolve and contradict the stored split (IGST on an intra-state supply, or
 *    CGST+SGST on an inter-state one): it is re-derived, because the stored shape is wrong;
 *  - the states cannot be resolved: the stored figures stand exactly as charged, labelled as not
 *    independently derived, and the basis says which side is missing.
 */
function taxSplitFor(order) {
  const stored = {
    cgstAmount: order.cgstAmount == null ? null : Number(order.cgstAmount),
    sgstAmount: order.sgstAmount == null ? null : Number(order.sgstAmount),
    igstAmount: order.igstAmount == null ? null : Number(order.igstAmount),
    placeOfSupply: order.placeOfSupply || null,
    taxSplitDerived: false,
  };

  const listingLocation = [order.inventoryItem?.locationCity, order.inventoryItem?.locationState].filter(Boolean).join(', ');
  const supplier = resolveSupplierState({
    company: order.seller?.company,
    listingLocation,
    storedSupplierState: order.supplierState || null,
  });
  const place = resolvePlaceOfSupply({
    shippingAddress: order.shippingAddress,
    storedPlaceOfSupply: order.placeOfSupply,
    buyerCompanyState: order.buyer?.company?.state,
  });
  const supplierState = supplier.state;
  const placeOfSupply = place.state;
  const sameState = Boolean(supplierState && placeOfSupply)
    && supplierState.toLowerCase() === placeOfSupply.toLowerCase();
  const basis = {
    supplierState,
    supplierSource: supplier.source,
    placeOfSupply,
    placeOfSupplySource: place.source,
    sameState,
    // False when a side is missing: the figures then stand as charged, not as checked.
    verified: Boolean(supplierState && placeOfSupply),
    missing: [
      !supplierState ? 'supplier state' : null,
      !placeOfSupply ? 'buyer state / place of supply' : null,
    ].filter(Boolean),
  };

  const goodsGst = order.goodsGstAmount == null ? null : Number(order.goodsGstAmount);
  const hasStoredSplit = stored.cgstAmount !== null || stored.igstAmount !== null;
  const storedIsIntra = (stored.cgstAmount || 0) > 0 && !(stored.igstAmount > 0);
  const storedIsInter = (stored.igstAmount || 0) > 0 && !(stored.cgstAmount > 0);
  const contradicts = basis.verified
    && ((storedIsIntra && !sameState) || (storedIsInter && sameState));

  if (hasStoredSplit && !contradicts) return { ...stored, taxSplitBasis: basis };
  if (!basis.verified || goodsGst === null) return { ...stored, taxSplitBasis: basis };

  const cgst = sameState ? Math.round(goodsGst * 50) / 100 : null;
  return {
    cgstAmount: cgst,
    sgstAmount: cgst === null ? null : Math.round((goodsGst - cgst) * 100) / 100,
    igstAmount: sameState ? null : goodsGst,
    placeOfSupply,
    taxSplitDerived: true,
    taxSplitBasis: basis,
  };
}

export async function getOrders(req, res, next) {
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

    const { orders, total } = await orderRepository.findMany({
      buyerId,
      sellerId,
      status: req.query.status,
      skip,
      limit,
    });

    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      orders,
      total,
      page,
      limit,
      totalPages,
    });
  } catch (err) {
    next(err);
  }
}

export async function getOrderById(req, res, next) {
  try {
    const { id } = req.params;
    const order = await orderRepository.findById(id, { includeRelations: true, withContact: req.user.role === 'ADMIN' });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const isParty =
      req.user.role === 'ADMIN' ||
      order.buyerId === req.user.id ||
      order.sellerId === req.user.id;

    if (!isParty) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to view this order.',
      });
    }

    // The GSTIN's state code decides the supplier's state, and the counterparty projection does
    // not carry a GSTIN. Without it the split cannot be checked and the stored figures are taken
    // on trust, which is how an inter-state sale ended up printed as CGST+SGST.
    const companyIds = [order.seller?.company?.id, order.buyer?.company?.id].filter(Boolean);
    if (companyIds.length) {
      const companies = await db.company
        .findMany({
          where: { id: { in: companyIds } },
          select: { id: true, companyName: true, city: true, state: true, gstin: true, gstinStatus: true },
        })
        .catch(() => []);
      const byId = new Map(companies.map((c) => [c.id, c]));
      if (order.seller?.company?.id && byId.has(order.seller.company.id)) order.seller.company = byId.get(order.seller.company.id);
      if (order.buyer?.company?.id && byId.has(order.buyer.company.id)) order.buyer.company = byId.get(order.buyer.company.id);
    }

    // The timeline the buyer sees: every recorded status change, oldest first.
    let statusEvents = await listStatusEvents(order.id).catch(() => []);

    // The payment on this order, so the page can say what the money is doing without a second
    // request that may return a different set of rows.
    const payment = await db.payment
      .findFirst({ where: { orderId: order.id }, orderBy: { createdAt: 'desc' } })
      .catch(() => null);

    // An order created before the status event table was written to has no rows, and the page then
    // told the buyer nothing had ever happened to their order. The order row itself is the record
    // of where it stands, so it supplies a single event rather than an empty story.
    if (!statusEvents || statusEvents.length === 0) {
      statusEvents = [{
        id: `order-${order.id}`,
        status: order.status,
        note: 'Order placed',
        actorRole: 'BUYER',
        createdAt: order.createdAt,
        derived: true,
      }];
    }

    // The money moving is part of what happened to the order, and the timeline used to leave it
    // out: a paid order listed only "Order placed". Appended after the fallback above, so an
    // order with no recorded status changes still starts with the fact that it was placed.
    const paymentAt = payment?.paidAt || payment?.heldAt || null;
    if (payment && paymentAt) {
      statusEvents = [
        ...statusEvents,
        {
          id: `payment-${payment.id}`,
          status: order.status,
          note: `Payment ${String(payment.status || '').toLowerCase()} · ₹${Number(payment.amount || 0).toLocaleString('en-IN')}`,
          actorRole: 'BUYER',
          createdAt: paymentAt,
          derived: true,
        },
      ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    }

    res.status(200).json({
      success: true,
      order: {
        ...order,
        ...taxSplitFor(order),
        payment,
        inventoryItem: toPublicProduct(order.inventoryItem),
        statusEvents,
      },
    });
  } catch (err) {
    next(err);
  }
}

class OrderRequestError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

const toMoney = (value) => Math.round(Number(value) * 100) / 100;

/**
 * Place an order.
 *
 * Money integrity rules, all enforced here on the server:
 *  - the unit price comes from the inventory listing, or from the accepted offer being
 *    converted (never from the request body);
 *  - the total is price x quantity, rounded to 2 decimals;
 *  - stock is reserved with a conditional decrement inside the same transaction, so two
 *    buyers cannot buy the last unit and a failed order never leaves stock reduced;
 *  - escrow starts at ESCROW_PENDING, because no money has moved yet.
 */
export async function createOrder(req, res, next) {
  try {
    const validatedData = orderSchema.parse(req.body);
    const buyerId = req.user.id;

    // An order with no commission frozen on it can never be paid out correctly, so it is not
    // created at all: the seller would otherwise see a deal whose payout reads "not configured".
    if (!platformConfig.commissionPercent) {
      return res.status(500).json({
        success: false,
        message: 'Commission configuration missing. The platform commission rate is not set, so this order cannot be priced. Ask the platform operator to set PLATFORM_COMMISSION_PERCENT and try again.',
      });
    }

    const { order, itemTitle, itemUnit, alreadyExisted } = await db.$transaction(async (tx) => {
      const item = await tx.inventoryItem.findUnique({
        where: { id: validatedData.inventoryItemId },
      });

      if (!item) {
        throw new OrderRequestError(404, 'Associated inventory item not found.');
      }
      if (item.status !== 'ACTIVE') {
        throw new OrderRequestError(409, 'This listing is no longer available for ordering.');
      }
      if (item.sellerId === buyerId) {
        throw new OrderRequestError(400, 'You cannot place an order on your own inventory.');
      }

      const itemTitle = item.title || item.productName;
      let unitPrice = Number(item.listingPrice ?? item.unitPrice);

      if (validatedData.offerId) {
        // Idempotency: an offer converts into at most one order.
        const existingOrder = await tx.order.findUnique({ where: { offerId: validatedData.offerId } });
        if (existingOrder) {
          return { order: existingOrder, itemTitle, itemUnit: item.unit, alreadyExisted: true };
        }

        const offer = await tx.offer.findUnique({
          where: { id: validatedData.offerId },
          include: { rfq: true },
        });

        if (!offer) {
          throw new OrderRequestError(404, 'The offer being accepted no longer exists.');
        }
        if (offer.rfq.buyerId !== buyerId) {
          throw new OrderRequestError(403, 'This offer belongs to another buyer.');
        }
        if (offer.rfq.inventoryItemId !== item.id) {
          throw new OrderRequestError(400, 'This offer does not belong to the given inventory item.');
        }
        if (offer.status !== 'ACCEPTED') {
          throw new OrderRequestError(409, 'Only an accepted offer can be converted into an order.');
        }
        if (Number(offer.quantity) !== validatedData.quantity) {
          throw new OrderRequestError(400, 'Order quantity must match the quantity of the accepted offer.');
        }

        unitPrice = Number(offer.amount);
      }

      // Conditional decrement: this single statement is what makes the stock check safe
      // under concurrent orders.
      const reserved = await tx.inventoryItem.updateMany({
        where: { id: item.id, quantity: { gte: validatedData.quantity } },
        data: { quantity: { decrement: validatedData.quantity } },
      });

      if (reserved.count !== 1) {
        const fresh = await tx.inventoryItem.findUnique({
          where: { id: item.id },
          select: { quantity: true },
        });
        const available = fresh ? fresh.quantity : 0;
        throw new OrderRequestError(
          409,
          `Only ${available} unit${available === 1 ? '' : 's'} available for this listing; ${validatedData.quantity} requested.`
        );
      }

      // Mark the listing sold once nothing is left. This is evaluated against the row as it
      // stands after the decrement, so concurrent buyers cannot leave a sold-out listing ACTIVE.
      await tx.inventoryItem.updateMany({
        where: { id: item.id, quantity: 0 },
        data: { status: 'SOLD' },
      });

      const breakdown = priceBreakdownFor({
        unitPrice,
        quantity: validatedData.quantity,
        ...(await taxContextFor(tx, {
          buyerId: req.user.id,
          sellerId: item.sellerId,
          category: item.category,
          hsnCode: item.hsnCode,
          listingLocation: [item.locationCity, item.locationState].filter(Boolean).join(', ') || null,
          // The buyer's state decides CGST+SGST vs IGST. If the company record has none, the
          // GSTIN given on this order and the delivery address both name it.
          buyerGstin: validatedData.buyerGstin || null,
          shippingAddress: validatedData.shippingAddress || null,
        })),
      });
      if (breakdown.commissionAmount === null) {
        throw new OrderRequestError(500, 'Commission configuration missing. The platform commission rate is not set, so this order cannot be priced.');
      }
      // Goods GST is the client's per-category rate. A category with no rate used to let the
      // order through with no tax line at all, which then surfaced as a proforma invoice nobody
      // could claim input credit on. Refuse here, while the buyer is still on the page.
      if (breakdown.goodsGstRatePercent === null || breakdown.goodsGstRatePercent === undefined) {
        throw new OrderRequestError(
          409,
          `The GST rate for "${item.category || 'this category'}" is not configured, so this order cannot be priced. The platform team sets it per category in Settings.`
        );
      }

      const created = await orderRepository.create(
        {
          buyerId,
          sellerId: item.sellerId,
          inventoryItemId: item.id,
          quantity: validatedData.quantity,
          ...breakdown,
          status: 'PROCESSING',
          shippingAddress: validatedData.shippingAddress || '',
          offerId: validatedData.offerId || null,
        },
        tx
      );

      // Written with SQL: the generated Prisma client in some environments predates the
      // buyerGstin column, and a create carrying an unknown field would throw.
      if (validatedData.buyerGstin) {
        await tx.$executeRawUnsafe(
          `UPDATE "Order" SET "buyerGstin" = $1 WHERE "id" = $2`,
          String(validatedData.buyerGstin).toUpperCase(),
          created.id
        );
      }

      await orderRepository.addStatusEvent(
        created.id,
        { status: created.status, actorRole: 'BUYER', note: null },
        tx
      );

      return { order: created, itemTitle, itemUnit: item.unit, alreadyExisted: false };
    });

    if (!alreadyExisted) {
      await notificationRepository
        .create({
          userId: order.sellerId,
          type: 'ORDER_RECEIVED',
          title: 'New B2B Order Received!',
          // The buyer quotes the invoice number, so the notification carries that and not a slice
          // of a database id nobody can search for.
          message: `Order ${order.invoiceNumber || `#${order.id.slice(0, 8)}`} received for ${qtyWithUnit(itemUnit, validatedData.quantity)} of ${itemTitle}.`,
        })
        .catch(() => null);
    }

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      order,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /orders/:id/cancel - the buyer calls the order off before anything has moved.
 *
 * Allowed while the goods have not been dispatched and no money has been captured. The stock goes
 * back on the listing in the same transaction, the order records who cancelled it, and any
 * payment intent still pending is closed so a late capture cannot land on a cancelled order.
 * Once money is held or the seller has dispatched, cancelling is a dispute, not a cancellation.
 */
export async function cancelOrder(req, res, next) {
  try {
    const order = await orderRepository.findById(req.params.id, { includeRelations: false });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    const isBuyer = order.buyerId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';
    if (!isBuyer && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Only the buyer can cancel this order.' });
    }
    if (order.status === 'CANCELLED') {
      return res.status(200).json({ success: true, alreadyCancelled: true, order });
    }
    if (['COMPLETED', 'DELIVERED'].includes(order.status) || order.fulfillmentStatus === 'DELIVERED') {
      return res.status(409).json({
        success: false,
        message: 'This order has already been delivered, so it cannot be cancelled. Raise a dispute from the order instead.',
      });
    }
    // The order's own status counts as dispatch evidence. A seller marking "in transit" used to
    // send only the status, so the fulfillment flag stayed empty and the buyer could still cancel
    // an order that was already on a truck.
    const dispatched = Boolean(order.trackingNumber)
      || ['IN_TRANSIT', 'DISPATCHED', 'SHIPPED'].includes(String(order.status || ''))
      || ['DISPATCHED', 'SHIPPED', 'IN_TRANSIT'].includes(String(order.fulfillmentStatus || ''));
    if (dispatched) {
      return res.status(409).json({
        success: false,
        message: 'The seller has already dispatched this order, so it cannot be cancelled. Raise a dispute from the order instead.',
      });
    }

    const payment = await db.payment.findFirst({ where: { orderId: order.id } });
    if (payment && ['PAID', 'HELD', 'RELEASED'].includes(payment.status)) {
      return res.status(409).json({
        success: false,
        message: 'Money for this order has already been captured, so it cannot be cancelled. Raise a dispute from the order and the team will review it.',
      });
    }

    const cancelled = await db.$transaction(async (tx) => {
      await tx.inventoryItem.update({
        where: { id: order.inventoryItemId },
        data: { quantity: { increment: Number(order.quantity) } },
      });
      // A listing marked SOLD is live again once its stock is back.
      await tx.inventoryItem.updateMany({
        where: { id: order.inventoryItemId, status: 'SOLD' },
        data: { status: 'ACTIVE' },
      });

      const updated = await tx.order.update({
        where: { id: order.id },
        data: { status: 'CANCELLED' },
      });
      await orderRepository.addStatusEvent(order.id, {
        status: 'CANCELLED',
        actorRole: req.user.role,
        note: req.body?.reason ? String(req.body.reason).slice(0, 500) : null,
      }, tx);

      if (payment && payment.status === 'PENDING') {
        await tx.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
        await tx.paymentEvent.create({
          data: {
            paymentId: payment.id,
            type: 'PAYMENT_FAILED',
            fromStatus: 'PENDING',
            toStatus: 'FAILED',
            source: 'API',
            detail: { reason: 'order_cancelled' },
          },
        });
      }

      return updated;
    });

    await notificationRepository
      .create({
        userId: order.sellerId,
        type: 'ORDER_STATUS',
        title: `Order ${order.invoiceNumber || `#${order.id.slice(0, 8)}`} was cancelled`,
        message: 'The buyer cancelled this order before dispatch. The stock is back on the listing.',
      })
      .catch(() => null);

    res.status(200).json({ success: true, order: cancelled });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const validatedData = orderStatusSchema.parse(req.body);

    const order = await orderRepository.findById(id, { includeRelations: false });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const isParty =
      req.user.role === 'ADMIN' ||
      order.buyerId === req.user.id ||
      order.sellerId === req.user.id;

    if (!isParty) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    // The dispatch record - what left the warehouse, with which carrier and under which number -
    // is the seller's account of the parcel, and it is the evidence a dispute turns on. It used to
    // be written before the role and transition check below, and that check only runs when the
    // request also moves `status`: a buyer sending nothing but {"fulfillmentStatus":"DELIVERED"}
    // got a 200 with all three fields saved and no rule applied. Refused here, before anything is
    // written, so a refused request saves nothing at all - not the fields, not a status event.
    const dispatchFieldsGiven = validatedData.fulfillmentStatus !== undefined
      || validatedData.carrier !== undefined
      || validatedData.trackingNumber !== undefined;
    if (dispatchFieldsGiven && req.user.role !== 'ADMIN' && order.sellerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the seller can set the dispatch status, carrier or tracking number on this order.',
      });
    }

    const updateData = {};

    // Who may move an order where. Without this a seller could mark their own order delivered and
    // completed, which is the buyer's confirmation to give, and either side could cancel an order
    // after dispatch with the stock and the money untouched. Cancellation goes through
    // POST /orders/:id/cancel, which returns the stock and settles the payment intent.
    // A seller may ship and deliver in one step (a local drop needs no transit status), but never
    // COMPLETED: confirming receipt is the buyer's act. Cancellation goes through the cancel action.
    const SELLER_TRANSITIONS = {
      PROCESSING: ['IN_TRANSIT', 'DISPATCHED', 'SHIPPED', 'DELIVERED'],
      IN_TRANSIT: ['DELIVERED'],
      DISPATCHED: ['DELIVERED'],
      SHIPPED: ['DELIVERED'],
    };
    const BUYER_TRANSITIONS = { DELIVERED: ['COMPLETED'] };

    if (validatedData.carrier !== undefined) updateData.carrier = validatedData.carrier || null;
    if (validatedData.trackingNumber !== undefined) updateData.trackingNumber = validatedData.trackingNumber || null;
    if (validatedData.fulfillmentStatus !== undefined) updateData.fulfillmentStatus = validatedData.fulfillmentStatus || null;

    // A seller can clear a tracking number they typed wrongly, but not once the order has been
    // delivered: by then it is the buyer's record of what arrived and when. Until then an empty
    // value is a correction, not a disappearance of dispatch evidence - the order's own status
    // still says whether the goods left.
    const delivered = ['DELIVERED', 'COMPLETED'].includes(String(order.status || ''))
      || String(order.fulfillmentStatus || '') === 'DELIVERED';
    if (delivered) {
      const cleared = (validatedData.trackingNumber === '' || validatedData.carrier === '');
      if (cleared) {
        return res.status(409).json({
          success: false,
          // A correction (a new value) is accepted after delivery and recorded; removing the
          // record is not, because by then it is the buyer's account of what arrived.
          message: 'This order has already been delivered, so its tracking number and carrier cannot be removed. A correction with the real values is still accepted.',
        });
      }
    }
    // Moving to a dispatched status records that the goods have left, even when the seller sends
    // only the status: the record has to agree with what happened.
    if (!updateData.fulfillmentStatus && ['IN_TRANSIT', 'DISPATCHED', 'SHIPPED'].includes(String(validatedData.status || ''))) {
      updateData.fulfillmentStatus = validatedData.status;
    }

    // A request that repeats the order's current status is a tracking update, not a move: it was
    // being refused as an illegal transition ("an order that is PROCESSING cannot be moved to
    // PROCESSING"), so a seller could neither clear a mistyped number nor correct one.
    const statusChanges = Boolean(validatedData.status) && validatedData.status !== order.status;

    if (statusChanges && req.user.role !== 'ADMIN') {
      const allowed = req.user.role === 'SELLER'
        ? SELLER_TRANSITIONS[order.status] || []
        : BUYER_TRANSITIONS[order.status] || [];

      if (validatedData.status === 'CANCELLED') {
        return res.status(409).json({
          success: false,
          message: 'Use the cancel action: it returns the stock to the listing and settles any payment intent. A status change alone would leave both untouched.',
        });
      }
      if (!allowed.includes(validatedData.status)) {
        return res.status(409).json({
          success: false,
          message: `An order that is ${order.status} cannot be moved to ${validatedData.status} by the ${req.user.role.toLowerCase()}. Allowed now: ${allowed.length ? allowed.join(', ') : 'nothing further'}.`,
        });
      }

      // Escrow is the reason the buyer pays before the goods move. Dispatching against money that
      // was never captured leaves the seller unprotected and the buyer's order already gone; the
      // move is refused until the payment is in escrow. The desk can still override it.
      const DISPATCH_STATES = ['IN_TRANSIT', 'DISPATCHED', 'SHIPPED', 'DELIVERED'];
      if (DISPATCH_STATES.includes(String(validatedData.status)) && order.escrowStatus !== 'ESCROW_SECURED') {
        const payment = await db.payment.findFirst({ where: { orderId: order.id }, orderBy: { createdAt: 'desc' } });
        const paymentState = payment ? String(payment.status).toLowerCase() : 'not started';
        return res.status(409).json({
          success: false,
          message:
            `This order's payment has not been captured yet (escrow ${String(order.escrowStatus || 'pending').toLowerCase()}, payment ${paymentState}), `
            + 'so it cannot be marked dispatched or delivered. It can move once the buyer has paid into escrow; the platform desk can override this.',
        });
      }
      updateData.status = validatedData.status;
    } else if (statusChanges && req.user.role === 'ADMIN') {
      updateData.status = validatedData.status;
    }

    // One entry for the whole request. A move and a tracking number given together used to lose the
    // move and read only as the number; a move with no number fell back to the raw fulfillment enum.
    const trackingPhrase = updateData.trackingNumber
      ? `Tracking ${updateData.trackingNumber}${updateData.carrier ? ` via ${updateData.carrier}` : ''}`
      : null;
    const note = [
      updateData.status ? STATUS_NOTE[updateData.status] || null : null,
      trackingPhrase,
    ].filter(Boolean).join(' · ') || null;

    const updated = await orderRepository.updateStatus(id, updateData, {
      actorRole: req.user.role,
      note,
    });

    // A tracking correction changes no status, so the status-event writer above never saw it.
    // It is still a change to the record a buyer reads, so it gets its own row - but only when
    // something actually changed: saving the dispatch panel untouched appended a
    // "Tracking corrected to X" entry for a correction that never happened.
    const trackingTouched = validatedData.trackingNumber !== undefined || validatedData.carrier !== undefined;
    const trackingChanged = trackingTouched
      && ((updated.trackingNumber || null) !== (order.trackingNumber || null)
        || (updated.carrier || null) !== (order.carrier || null));
    if (!statusChanges && trackingChanged) {
      const correctionNote = updated.trackingNumber
        ? `Tracking corrected to ${updated.trackingNumber}${updated.carrier ? ` via ${updated.carrier}` : ''}`
        : 'Tracking number and carrier cleared';
      await orderRepository.addStatusEvent(order.id, {
        status: order.status,
        actorRole: req.user.role,
        note: correctionNote,
      }, undefined).catch(() => null);
    }

    // The other party cannot see the parcel move. A status change is the one signal they are
    // waiting for, so it is written to their notifications: the buyer hears about every seller
    // update, and the seller hears when the buyer completes or cancels.
    const statusChanged = Boolean(updateData.status) && updateData.status !== order.status;
    if (statusChanged) {
      const recipientId = req.user.id === order.buyerId ? order.sellerId : order.buyerId;
      const label = ORDER_STATUS_LABEL[updated.status] || updated.status;
      await notificationRepository
        .create({
          userId: recipientId,
          type: 'ORDER_STATUS',
          // The number the buyer quotes on the phone, not a slice of the database id.
          title: `Order ${order.invoiceNumber || `#${order.id.slice(0, 8)}`} is now ${label}`,
          message: note
            ? `Status changed to ${label}. ${note}.`
            : `Status changed to ${label}.`,
        })
        .catch(() => null);
    }

    res.status(200).json({
      success: true,
      message: trackingTouched && !statusChanges && !trackingChanged
        ? 'Nothing changed, so nothing was saved.'
        : 'Order updated successfully.',
      order: updated,
      ...(trackingTouched && !statusChanges && !trackingChanged ? { unchanged: true } : {}),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /orders/:id/invoice - the order as a PDF the buyer can keep.
 *
 * When the platform's own GSTIN and legal name are not configured, this is issued as a proforma
 * with that said on the document. It never prints a GSTIN or a legal name the client has not given.
 */
/**
 * How an invoice should name a party's GSTIN. A number on file that the platform has not finished
 * checking is not the same as no number at all: printing "not provided" hides a registration the
 * client did give us, so the status is said out loud instead.
 */
function gstinLine(company, who) {
  const gstin = company?.gstin ? String(company.gstin).trim() : '';
  if (!gstin) return `not provided by the ${who}`;
  const status = String(company?.gstinStatus || '').toUpperCase();
  if (status === 'VERIFIED') return gstin;
  if (status === 'PENDING') return `${gstin} (PENDING verification)`;
  if (status === 'REJECTED') return `${gstin} (verification FAILED)`;
  return gstin;
}

export async function downloadInvoice(req, res, next) {
  try {
    const order = await orderRepository.findById(req.params.id, { includeRelations: true });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    const isParty = req.user.role === 'ADMIN' || order.buyerId === req.user.id || order.sellerId === req.user.id;
    if (!isParty) {
      return res.status(403).json({ success: false, message: 'You do not have access to this action.' });
    }

    const seller = order.seller || {};
    const buyer = order.buyer || {};
    const item = order.inventoryItem || {};

    // The counterparty select nests the company and carries no GSTIN, and the user record's
    // companyId is not in that projection either - so the lookup key is the nested company id.
    // Keying off seller.companyId silently produced an empty list and the invoice printed "not
    // provided" for a GSTIN the client had already given us.
    const companyIds = [seller.company?.id, buyer.company?.id].filter(Boolean);
    const companies = companyIds.length
      ? await db.company.findMany({
        where: { id: { in: companyIds } },
        select: { id: true, companyName: true, city: true, state: true, gstin: true, gstinStatus: true },
      }).catch(() => [])
      : [];
    const companyById = new Map(companies.map((c) => [c.id, c]));
    seller.company = companyById.get(seller.company?.id) || seller.company || null;
    buyer.company = companyById.get(buyer.company?.id) || buyer.company || null;
    // The split is computed AFTER the company records are reloaded. Computed before, the supplier
    // state came from the listing fallback because the GSTIN had not been read yet, and this
    // document then carried a different split from the order page it belongs to.
    Object.assign(order, taxSplitFor(order));
    const money = (value) => (value === null || value === undefined ? null : Number(value));
    const inr = (value) => (value === null || value === undefined
      ? '-'
      : `Rs. ${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

    const gstReady = Boolean(platformConfig.gstin && platformConfig.legalName);
    const lines = [];
    lines.push({ text: platformConfig.legalName || 'Dead2Deal', size: 18, bold: true, gap: 20 });
    lines.push({ text: gstReady ? 'Tax invoice' : 'Proforma invoice (not a tax invoice)', size: 13, bold: true, gap: 22 });
    if (!gstReady) {
      lines.push({ text: 'The platform GSTIN and registered legal name are not configured, so this', gap: 16 });
      lines.push({ text: 'document is a proforma and not a tax invoice.', gap: 14 });
    }
    if (platformConfig.gstin) lines.push({ text: `Platform GSTIN: ${platformConfig.gstin}`, gap: 16 });

    // The human number, not a database id nobody can quote on a call.
    lines.push({ text: `Order: ${order.invoiceNumber || order.id}`, gap: 22 });
    // Dates on a document an Indian buyer files are IST dates: UTC printed the previous day
    // for anything placed after 05:30 local time.
    const istDate = (value) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
    lines.push({ text: `Placed: ${istDate(order.createdAt)}`, gap: 15 });
    lines.push({ text: `Status: ${order.status}`, gap: 15 });
    lines.push({ text: '', gap: 8 });
    lines.push({ text: 'Buyer', bold: true, gap: 16 });
    lines.push({ text: `${buyer.name || 'Buyer'}${buyer.email ? ` (${buyer.email})` : ''}`, gap: 14 });
    if (order.shippingAddress) lines.push({ text: `Deliver to: ${order.shippingAddress}`, gap: 14 });
    lines.push({ text: `Invoice no: ${order.invoiceNumber || `D2D/${String(order.id).slice(-8).toUpperCase()}`}`, gap: 14 });
    if (order.placeOfSupply) lines.push({ text: `Place of supply: ${order.placeOfSupply}`, gap: 14 });
    lines.push({ text: '', gap: 8 });
    lines.push({ text: 'Seller', bold: true, gap: 16 });
    lines.push({ text: `${seller.company?.companyName || seller.name || 'Seller'}${seller.company?.city ? `, ${seller.company.city}` : ''}`, gap: 14 });
    lines.push({ text: `GSTIN: ${gstinLine(seller.company, 'seller')}`, gap: 14 });
    // The split is decided by the supplier's state against the place of supply, so the document
    // says which supplier state was used and where it came from, beside the GSTIN it printed.
    // Read here, after the company record was reloaded: the counterparty projection has no GSTIN.
    const supplier = resolveSupplierState({
      company: seller.company,
      listingLocation: [item.locationCity, item.locationState].filter(Boolean).join(', '),
    });
    if (supplier.state) {
      const source = supplier.source === 'gstin' ? `GSTIN ${seller.company?.gstin}`
        : supplier.source === 'company' ? 'company record'
          : supplier.source === 'listing' ? 'the listing location'
            : 'stored supplier state';
      lines.push({ text: `Supplier state: ${supplier.state} (from ${source})`, gap: 14 });
    }
    lines.push({ text: '', gap: 8 });
    lines.push({ text: 'Buyer GSTIN', bold: true, gap: 16 });
    // The buyer can put the GSTIN they want on the document against the order itself, which wins
    // over whatever their company record happens to hold.
    lines.push({ text: order.buyerGstin ? order.buyerGstin : gstinLine(buyer.company, 'buyer'), gap: 14 });
    lines.push({ text: '', gap: 10 });
    lines.push({ text: 'Line', bold: true, gap: 16 });
    const title = String(item.title || item.productName || 'Listing');
    lines.push({ text: title.length > 70 ? `${title.slice(0, 67)}...` : title, gap: 14 });
    lines.push({ text: `HSN/SAC: ${order.hsnCode || item.hsnCode || 'not provided'}`, gap: 14 });
    // A unit price rounded to two decimals does not always multiply back to the line total
    // (1,05,084.75 / 2 = 52,542.375). Show enough decimals that the arithmetic on the page checks
    // out instead of printing a figure that is off by a paisa.
    const qty = Math.max(Number(order.quantity) || 1, 1);
    const lineBase = money(order.subtotal) ?? money(order.totalAmount) ?? 0;
    const storedUnit = money(order.unitPrice);
    // A stored unit price rounded to paise does not always multiply back to the line total
    // (52,542.38 x 2 = 1,05,084.76 against a subtotal of 1,05,084.75). When it does not, the
    // exact quotient is printed so the arithmetic on the page agrees with the totals.
    const unitPrice = storedUnit !== null && Math.abs(storedUnit * qty - lineBase) <= 0.005
      ? storedUnit
      : lineBase / qty;
    const unitText = Number(unitPrice).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
    // The listing's own unit belongs on the invoice line: "500 x Rs. 45.00" is not a quantity a
    // buyer can check against what arrived.
    const lineUnit = String(order.inventoryItem?.unit || '').trim();
    lines.push({ text: `${order.quantity}${lineUnit ? ` ${lineUnit}` : ''} x Rs. ${unitText}`, gap: 14 });
    if (money(order.subtotal) !== null) lines.push({ text: `Subtotal: ${inr(money(order.subtotal))}`, gap: 14 });
    if (money(order.commissionAmount) !== null) {
      lines.push({ text: `Platform commission (${money(order.commissionPercent)}%): ${inr(money(order.commissionAmount))}`, gap: 14 });
    }
    if (money(order.gstAmount) !== null) {
      lines.push({ text: `GST on commission (${money(order.gstRatePercent)}%): ${inr(money(order.gstAmount))}`, gap: 14 });
    }
    // Tax on the goods themselves, with the split a B2B buyer needs to claim input credit.
    if (money(order.goodsGstAmount) !== null) {
      lines.push({ text: `GST on goods (${money(order.goodsGstRatePercent)}%): ${inr(money(order.goodsGstAmount))}`, gap: 14 });
      if (money(order.cgstAmount) !== null) {
        lines.push({ text: `  CGST: ${inr(money(order.cgstAmount))}   SGST: ${inr(money(order.sgstAmount))}`, gap: 14 });
      } else if (money(order.igstAmount) !== null) {
        lines.push({ text: `  IGST: ${inr(money(order.igstAmount))}`, gap: 14 });
      } else {
        // Without both states the sale cannot be placed intra- or inter-state. Name the side that
        // is actually missing - it was reported as the buyer's state even when the supplier's was
        // the one nobody knew - and say what to do about it.
        const missing = order.taxSplitBasis?.missing || ['buyer state / place of supply'];
        lines.push({ text: `  Split not shown: the ${missing.join(' and the ')} is not on record for this order.`, gap: 14 });
        lines.push({ text: '  Ask the platform desk to add it before using this as a tax invoice.', gap: 14 });
      }
    } else {
      lines.push({ text: 'GST on goods: not configured for this category, so this document cannot', gap: 14 });
      lines.push({ text: 'be used to claim input credit. It stays a proforma.', gap: 14 });
    }
    if (money(order.goodsGstAmount) !== null && (money(order.cgstAmount) !== null || money(order.igstAmount) !== null)
      && order.taxSplitBasis && order.taxSplitBasis.verified === false) {
      // The tax that was charged stands; what could not be checked is the state behind it.
      lines.push({ text: `  Split as charged on the order: the ${order.taxSplitBasis.missing.join(' and the ')} could not be established.`, gap: 14 });
    }
    lines.push({ text: `Freight: ${money(order.freightAmount) === null ? 'quoted separately after review' : inr(money(order.freightAmount))}`, gap: 14 });
    lines.push({ text: '', gap: 6 });
    lines.push({ text: `Order total: ${inr(money(order.totalAmount))}`, size: 13, bold: true, gap: 16 });

    // The seller's side of the same money: the commission and the GST on it are deducted from the
    // seller, so the invoice says what they actually receive instead of leaving the reader to work
    // it out. A null rate means the platform has not configured one, and then nothing is claimed.
    // The seller is paid on the taxable value of the goods. Goods GST is collected for the
    // government and passes through, so paying the seller the tax-inclusive total would hand them
    // the buyer's tax.
    const total = money(order.totalAmount) ?? 0;
    const taxableValue = money(order.subtotal) ?? total;
    const commission = money(order.commissionAmount);
    const commissionGst = money(order.gstAmount);
    if (commission !== null) {
      const net = Math.round((taxableValue - commission - (commissionGst ?? 0)) * 100) / 100;
      lines.push({ text: `Seller payout: ${inr(taxableValue)} taxable value - ${inr(commission)} commission${commissionGst !== null ? ` - ${inr(commissionGst)} GST on commission` : ''} = ${inr(net)}`, gap: 14 });
      lines.push({ text: 'Goods GST is not part of the payout: it is collected for the government and shown on this invoice separately.', gap: 14 });
    }
    lines.push({ text: '', gap: 6 });
    lines.push({ text: `Issued: ${istDate(new Date())}`, gap: 16 });
    // Numbers are never reused or reissued. Test orders were removed after numbering (0019 and
    // 0020 no longer exist), so the sequence has gaps; saying so on the document saves an
    // accountant from thinking an invoice went missing.

    const pdf = simplePdf(lines);
    res.setHeader('Content-Type', 'application/pdf');
    // A tax document must never be served from a cache with an older split on it.
    res.setHeader('Cache-Control', 'no-store, private, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    // Named after the invoice number the buyer quotes, not a slice of the order id. Slashes are
    // not allowed in a filename.
    const fileBase = String(order.invoiceNumber || order.id.slice(0, 8)).replace(/[^A-Za-z0-9-]+/g, '-');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${fileBase}.pdf"`);
    res.status(200).end(pdf);
  } catch (err) {
    next(err);
  }
}

/**
 * The buyer's GSTIN on an order.
 *
 * A buyer whose company record has no GSTIN (or who wants a different one on this document) can
 * set it here while the order has not been dispatched. Blank clears it.
 */
export async function setBuyerGstin(req, res, next) {
  try {
    const order = await orderRepository.findById(req.params.id, { includeRelations: false });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (order.buyerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Only the buyer can change the GSTIN on this order.' });
    }
    if (['CANCELLED', 'COMPLETED', 'DELIVERED'].includes(order.status) || ['DISPATCHED', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED'].includes(String(order.fulfillmentStatus || ''))) {
      return res.status(409).json({ success: false, message: 'This order has already been dispatched, so its invoice details are fixed. Ask the platform team to correct it.' });
    }
    // The route used to store whatever arrived: "ABC123" went onto an invoice. Validate first.
    const parsed = orderBuyerGstinSchema.safeParse({ buyerGstin: req.body?.buyerGstin ?? '' });
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues?.[0]?.message || 'That is not a valid GSTIN.',
      });
    }
    const value = String(parsed.data.buyerGstin || '').trim().toUpperCase();
    await db.$executeRawUnsafe(`UPDATE "Order" SET "buyerGstin" = $1 WHERE "id" = $2`, value || null, order.id);
    const updated = await orderRepository.findById(order.id, { includeRelations: false });
    return res.status(200).json({ success: true, order: updated });
  } catch (err) {
    next(err);
  }
}
