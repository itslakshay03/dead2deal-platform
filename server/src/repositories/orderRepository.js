import { randomUUID } from 'node:crypto';
import { db } from '../config/db.js';
import { PUBLIC_USER_SELECT, counterpartySelect } from '../utils/userSelect.js';
import { nextInvoiceNumber } from '../services/taxContext.js';

/**
 * Status history is written and read with plain SQL. The Prisma model exists
 * (OrderStatusEvent), but the generated client in some environments is older than the
 * migration, and the timeline must not depend on which client is installed.
 */
async function insertStatusEvent(client, { orderId, status, actorRole = null, note = null }) {
  // createdAt is written explicitly as UTC wall-clock, the same convention Prisma uses for every
  // other timestamp column. The column default (now()) would store the database session's local
  // time, and the page would then show every event 5h30m in the future in IST.
  await client.$executeRaw`
    INSERT INTO "OrderStatusEvent" ("id", "orderId", "status", "note", "actorRole", "createdAt")
    VALUES (${randomUUID()}, ${orderId}, ${status}::"OrderStatus", ${note}, ${actorRole}, (now() AT TIME ZONE 'utc'))
  `;
}

export async function listStatusEvents(orderId) {
  return await db.$queryRaw`
    SELECT "id", "status", "note", "actorRole", "createdAt"
    FROM "OrderStatusEvent"
    WHERE "orderId" = ${orderId}
    ORDER BY "createdAt" ASC
  `;
}

export const orderRepository = {
  async findMany({ buyerId, sellerId, status, skip = 0, limit = 20 } = {}) {
    const where = {
      ...(buyerId ? { buyerId } : {}),
      ...(sellerId ? { sellerId } : {}),
      ...(status ? { status } : {}),
    };

    const [orders, total] = await Promise.all([
      db.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        // The orders table renders the item and the other party, so the rows carry them.
        include: {
          // The unit travels with the row: the list prints the quantity, and "500" without the
          // listing's own unit is a number a buyer cannot read.
          inventoryItem: { select: { id: true, title: true, productName: true, category: true, images: true, unit: true } },
          buyer: { select: { id: true, name: true, company: { select: { companyName: true } } } },
          seller: { select: { id: true, name: true, company: { select: { companyName: true } } } },
        },
      }),
      db.order.count({ where }),
    ]);

    return { orders, total };
  },

  async findById(id, { includeRelations = true, withContact = false } = {}) {
    return await db.order.findUnique({
      where: { id },
      include: includeRelations
        ? {
            inventoryItem: true,
            buyer: { select: counterpartySelect(withContact) },
            seller: { select: counterpartySelect(withContact) },
          }
        : undefined,
    });
  },

  async findByOfferId(offerId) {
    return await db.order.findUnique({
      where: { offerId },
    });
  },

  /**
   * Create an order. Pass the transaction client (`tx`) when this runs inside
   * `db.$transaction`, so the order and the stock reservation commit together.
   * escrowStatus is only written when explicitly given; otherwise the schema default
   * (ESCROW_PENDING) applies, because no money has moved at order time.
   */
  async create(data, client = db) {
    const payload = {
      buyerId: data.buyerId,
      sellerId: data.sellerId,
      inventoryItemId: data.inventoryItemId,
      quantity: Number(data.quantity),
      totalAmount: Number(data.totalAmount),
      status: data.status || 'PROCESSING',
      shippingAddress: data.shippingAddress || '',
      offerId: data.offerId || null,
      fulfillmentStatus: data.fulfillmentStatus || null,
      carrier: data.carrier || null,
      trackingNumber: data.trackingNumber || null,
    };

    // The price breakdown frozen at creation. Nullable on purpose: an order placed before the
    // platform had a commission or GST setting stores null there rather than a guessed number.
    for (const field of [
      'unitPrice', 'subtotal', 'commissionPercent', 'commissionAmount', 'gstRatePercent', 'gstAmount',
      'goodsGstRatePercent', 'goodsGstAmount', 'cgstAmount', 'sgstAmount', 'igstAmount', 'freightAmount',
    ]) {
      if (data[field] !== undefined && data[field] !== null) payload[field] = Number(data[field]);
    }
    for (const field of ['hsnCode', 'placeOfSupply']) {
      if (data[field] !== undefined && data[field] !== null) payload[field] = String(data[field]);
    }

    if (data.escrowStatus) payload.escrowStatus = data.escrowStatus;

    const created = await client.order.create({ data: payload });

    // A number the buyer can quote, instead of a truncated database id.
    return await client.order.update({
      where: { id: created.id },
      data: { invoiceNumber: await nextInvoiceNumber(client) },
    });
  },

  /**
   * Change an order's status and record the change in the same transaction, so the timeline can
   * never disagree with the order itself.
   */
  async updateStatus(id, updateData, { actorRole = null, note = null } = {}) {
    return await db.$transaction(async (tx) => {
      const before = await tx.order.findUnique({ where: { id }, select: { status: true } });
      const updated = await tx.order.update({ where: { id }, data: updateData });

      if (before && updateData.status && before.status !== updateData.status) {
        await insertStatusEvent(tx, { orderId: id, status: updateData.status, actorRole, note });
      }

      return updated;
    });
  },

  async addStatusEvent(orderId, { status, actorRole = null, note = null }, client = db) {
    return await insertStatusEvent(client, { orderId, status, actorRole, note });
  },

  async delete(id) {
    return await db.order.delete({
      where: { id },
    });
  },
};

export default orderRepository;
