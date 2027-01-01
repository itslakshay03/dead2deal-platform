import { db } from '../config/db.js';
import { priceBreakdownFor } from '../utils/orderPricing.js';
import { counterpartySelect } from '../utils/userSelect.js';
import { taxContextFor, nextInvoiceNumber } from '../services/taxContext.js';
import { qtyWithUnit } from '../utils/plural.js';

export const rfqRepository = {
  async findMany({ buyerId, sellerId, status, inventoryItemId, withContact = false, skip = 0, limit = 20 } = {}) {
    const where = {
      ...(buyerId ? { buyerId } : {}),
      ...(sellerId ? { sellerId } : {}),
      ...(status ? { status } : {}),
      ...(inventoryItemId ? { inventoryItemId } : {}),
    };

    const [rfqs, total] = await Promise.all([
      db.rfq.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          // The listing's own city/state travel with the row: a seller whose company record has no
          // city still has one on the listing, and the offers screen shows it.
          inventoryItem: { select: { id: true, productName: true, title: true, category: true, unit: true, locationCity: true, locationState: true } },
          buyer: { select: counterpartySelect(withContact) },
          seller: { select: counterpartySelect(withContact) },
        },
      }),
      db.rfq.count({ where }),
    ]);

    return { rfqs, total };
  },

  /** Just the ids, for scoping another list (offers) to the RFQs a person is party to. */
  async findIds({ buyerId, sellerId } = {}) {
    const rows = await db.rfq.findMany({
      where: { ...(buyerId ? { buyerId } : {}), ...(sellerId ? { sellerId } : {}) },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  },

  async findById(id, { includeRelations = true, withContact = false } = {}) {
    return await db.rfq.findUnique({
      where: { id },
      include: includeRelations
        ? {
            inventoryItem: true,
            buyer: { select: counterpartySelect(withContact) },
            seller: { select: counterpartySelect(withContact) },
            offers: true,
          }
        : undefined,
    });
  },

  async create(data) {
    return await db.rfq.create({
      data: {
        buyerId: data.buyerId,
        sellerId: data.sellerId,
        inventoryItemId: data.inventoryItemId,
        quantity: Number(data.quantity),
        requestedPrice: Number(data.requestedPrice),
        notes: data.notes || null,
        message: data.message || data.notes || '',
        status: data.status || 'SUBMITTED',
      },
    });
  },

  async update(id, data) {
    return await db.rfq.update({
      where: { id },
      data,
    });
  },

  /**
   * Accept an RFQ as it was submitted and turn it into an order.
   *
   * Until now an RFQ could only be answered with an offer, and the buyer had to accept that
   * offer before anything became an order. A seller who is happy with the buyer's terms had no
   * way to say yes, so the deal stalled at "Submitted" on both sides. Accepting writes the
   * agreement down as an accepted offer and creates the order in the same transaction, so the
   * two can never disagree and a repeat call returns the same order instead of a second one.
   */
  async acceptRFQWithOrderTransaction({ rfqId, userId, role, shippingAddress = '' }) {
    return await db.$transaction(async (tx) => {
      const rfq = await tx.rfq.findUnique({
        where: { id: rfqId },
        include: { inventoryItem: { select: { id: true, title: true, productName: true, unitPrice: true, quantity: true, category: true, hsnCode: true, status: true, locationCity: true, locationState: true } } },
      });

      if (!rfq) {
        const err = new Error('RFQ not found.');
        err.statusCode = 404;
        throw err;
      }

      const isSeller = rfq.sellerId === userId;
      const isBuyer = rfq.buyerId === userId;
      const isAdmin = role === 'ADMIN';

      if (!isSeller && !isBuyer && !isAdmin) {
        const err = new Error('Forbidden. You are not a party to this RFQ.');
        err.statusCode = 403;
        throw err;
      }

      // A buyer cannot accept their own request: there has to be a seller answer to accept.
      if (isBuyer && !isAdmin) {
        const sellerOffer = await tx.offer.findFirst({
          where: { rfqId: rfq.id, senderId: rfq.sellerId, status: { in: ['SUBMITTED', 'COUNTER_OFFER'] } },
          orderBy: { createdAt: 'desc' },
        });
        const err = new Error(
          sellerOffer
            ? 'The seller has answered this RFQ. Accept their offer to create the order.'
            : 'The seller has not answered this RFQ yet. Only the seller can accept the request as it stands.'
        );
        err.statusCode = 409;
        err.offerId = sellerOffer ? sellerOffer.id : null;
        throw err;
      }

      const accepted = await tx.offer.findFirst({
        where: { rfqId: rfq.id, status: 'ACCEPTED' },
        orderBy: { createdAt: 'desc' },
        include: { orders: true },
      });

      if (accepted && accepted.orders.length) {
        return { rfq, offer: accepted, order: accepted.orders[0], alreadyProcessed: true };
      }

      if (rfq.status === 'ACCEPTED' && !accepted) {
        const err = new Error('This RFQ is already marked accepted.');
        err.statusCode = 409;
        throw err;
      }

      // Accepting an RFQ is a purchase too: the seller turning the buyer's request into an order
      // on a listing that is no longer on the market is the same defect as accepting an offer on
      // one. Same rule, same words as the direct order path.
      if (rfq.inventoryItem && rfq.inventoryItem.status !== 'ACTIVE') {
        const err = new Error('This listing is no longer available for ordering.');
        err.statusCode = 409;
        throw err;
      }

      const unitPrice = Number(rfq.requestedPrice);
      const quantity = Number(rfq.quantity);
      const item = rfq.inventoryItem;

      // Stock is reserved with a conditional decrement, so accepting more units than exist fails
      // here instead of overselling the listing.
      const reserved = await tx.inventoryItem.updateMany({
        where: { id: rfq.inventoryItemId, quantity: { gte: quantity } },
        data: { quantity: { decrement: quantity } },
      });

      if (reserved.count !== 1) {
        const fresh = await tx.inventoryItem.findUnique({
          where: { id: rfq.inventoryItemId },
          select: { quantity: true },
        });
        const available = fresh ? fresh.quantity : 0;
        const err = new Error(
          `Cannot accept this RFQ: only ${available} unit${available === 1 ? '' : 's'} left in stock, the request is for ${quantity}.`
        );
        err.statusCode = 409;
        throw err;
      }

      await tx.inventoryItem.updateMany({
        where: { id: rfq.inventoryItemId, quantity: 0 },
        data: { status: 'SOLD' },
      });

      const offer = await tx.offer.create({
        data: {
          rfqId: rfq.id,
          senderId: rfq.sellerId,
          amount: unitPrice,
          quantity,
          message: 'Accepted the RFQ at the price and quantity the buyer asked for.',
          status: 'ACCEPTED',
          actor: 'SELLER',
          history: [{ at: new Date().toISOString(), actor: 'SELLER', action: 'ACCEPTED_RFQ', unitPrice, quantity }],
        },
      });

      const order = await tx.order.create({
        data: {
          buyerId: rfq.buyerId,
          sellerId: rfq.sellerId,
          inventoryItemId: rfq.inventoryItemId,
          quantity,
          ...priceBreakdownFor({
            unitPrice,
            quantity,
            ...(await taxContextFor(tx, {
              buyerId: rfq.buyerId,
              sellerId: rfq.sellerId,
              category: item?.category || null,
              hsnCode: item?.hsnCode || null,
              listingLocation: [item?.locationCity, item?.locationState].filter(Boolean).join(', ') || null,
              // The delivery address is the last place the place of supply can be read from, and
              // this path used to drop it: an intra-state order came out with no CGST/SGST split
              // and an invoice that said the buyer state was not on record.
              shippingAddress: shippingAddress || null,
            })),
          }),
          status: 'PROCESSING',
          shippingAddress,
          offerId: offer.id,
        },
      });

      // A number the buyer can quote, instead of a truncated database id. It is used in the
      // notices below too: "Order #cmycnx3i" is not something anyone can look up.
      const numbered = await tx.order.update({ where: { id: order.id }, data: { invoiceNumber: await nextInvoiceNumber(tx) } });
      const orderNumber = numbered.invoiceNumber || `#${order.id.slice(0, 8)}`;

      await tx.orderStatusEvent.create({
        data: { orderId: order.id, status: 'PROCESSING', note: 'Created by accepting the buyer\'s RFQ.' },
      }).catch(() => null);

      const updatedRfq = await tx.rfq.update({ where: { id: rfq.id }, data: { status: 'ACCEPTED' } });

      const label = item?.title || item?.productName || 'the listing';
      await tx.notification.create({
        data: {
          userId: rfq.buyerId,
          type: 'DEAL_ACCEPTED',
          title: 'Your RFQ was accepted',
          message: `The seller accepted your RFQ for ${qtyWithUnit(item?.unit, quantity)} of "${label}". Order ${orderNumber} is created.`,
        },
      }).catch(() => null);

      await tx.notification.create({
        data: {
          userId: rfq.sellerId,
          type: 'DEAL_ACCEPTED',
          title: 'Deal confirmed',
          message: `You accepted the RFQ for ${qtyWithUnit(item?.unit, quantity)} of "${label}". Order ${orderNumber} is ready for processing.`,
        },
      }).catch(() => null);

      return { rfq: updatedRfq, offer, order, alreadyProcessed: false };
    });
  },

  async updateStatus(id, status) {
    return await db.rfq.update({
      where: { id },
      data: { status },
    });
  },

  async delete(id) {
    return await db.rfq.delete({
      where: { id },
    });
  },
};

export default rfqRepository;
