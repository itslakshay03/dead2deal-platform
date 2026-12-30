import { db } from '../config/db.js';

export const rfqRepository = {
  async findMany({ buyerId, sellerId, status, inventoryItemId, skip = 0, limit = 20 } = {}) {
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
          inventoryItem: { select: { id: true, productName: true, title: true, category: true } },
          buyer: { select: { id: true, name: true, email: true } },
          seller: { select: { id: true, name: true, email: true } },
        },
      }),
      db.rfq.count({ where }),
    ]);

    return { rfqs, total };
  },

  async findById(id, { includeRelations = true } = {}) {
    return await db.rfq.findUnique({
      where: { id },
      include: includeRelations
        ? {
            inventoryItem: true,
            buyer: {
              select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
                company: { select: { id: true, companyName: true, city: true, state: true, isVerified: true } },
              },
            },
            seller: {
              select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
                company: { select: { id: true, companyName: true, city: true, state: true, isVerified: true } },
              },
            },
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
