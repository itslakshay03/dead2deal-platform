import { db } from '../config/db.js';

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
          inventoryItem: { select: { id: true, title: true, productName: true, category: true, images: true } },
          buyer: { select: { id: true, name: true, company: { select: { companyName: true } } } },
          seller: { select: { id: true, name: true, company: { select: { companyName: true } } } },
        },
      }),
      db.order.count({ where }),
    ]);

    return { orders, total };
  },

  async findById(id, { includeRelations = true } = {}) {
    return await db.order.findUnique({
      where: { id },
      include: includeRelations
        ? {
            inventoryItem: true,
            buyer: true,
            seller: true,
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

    if (data.escrowStatus) payload.escrowStatus = data.escrowStatus;

    return await client.order.create({ data: payload });
  },

  async updateStatus(id, updateData) {
    return await db.order.update({
      where: { id },
      data: updateData,
    });
  },

  async delete(id) {
    return await db.order.delete({
      where: { id },
    });
  },
};

export default orderRepository;
