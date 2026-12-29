import { db, isPrismaConnected } from '../config/db.js';

export const inventoryRepository = {
  async findSellerInventory({ sellerId, status, category, condition, search, skip = 0, limit = 20 } = {}) {
    const where = {
      ...(sellerId ? { sellerId } : {}),
      ...(status ? { status } : {}),
      ...(category ? { category } : {}),
      ...(condition ? { condition } : {}),
      ...(search
        ? isPrismaConnected
          ? { OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { productName: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { brand: { contains: search, mode: 'insensitive' } },
            ] }
          : { search }
        : {}),
    };

    const [items, total] = await Promise.all([
      db.inventoryItem.findMany({
        where,
        skip,
        take: limit,
      }),
      db.inventoryItem.count({ where }),
    ]);

    return { items, total };
  },

  async findMarketplaceProducts({ category, condition, location, search, sort, skip = 0, limit = 20 } = {}) {
    const where = {
      status: 'ACTIVE',
      ...(category ? { category } : {}),
      ...(condition ? { condition } : {}),
      ...(location ? { locationCity: location } : {}),
      ...(search
        ? isPrismaConnected
          ? { OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { productName: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { brand: { contains: search, mode: 'insensitive' } },
            ] }
          : { search }
        : {}),
    };

    const [items, total] = await Promise.all([
      db.inventoryItem.findMany({
        where,
        skip,
        take: limit,
      }),
      db.inventoryItem.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id, { includeSeller = true } = {}) {
    return await db.inventoryItem.findUnique({
      where: { id },
      include: includeSeller ? { seller: true } : undefined,
    });
  },

  async create(data) {
    return await db.inventoryItem.create({
      data: {
        sellerId: data.sellerId,
        companyId: data.companyId || null,
        title: data.title || data.productName,
        productName: data.productName || data.title,
        sku: data.sku || null,
        category: data.category,
        description: data.description || null,
        quantity: Number(data.quantity) || 1,
        unitPrice: Number(data.unitPrice || data.listingPrice || 0),
        originalPrice: data.originalPrice ? Number(data.originalPrice) : null,
        listingPrice: data.listingPrice ? Number(data.listingPrice) : Number(data.unitPrice || 0),
        minPrice: data.minPrice ? Number(data.minPrice) : null,
        unit: data.unit || 'Units',
        moq: Number(data.moq) || 1,
        condition: data.condition || 'NEW_UNUSED',
        status: data.status || 'ACTIVE',
        warehouseLocation: data.warehouseLocation || null,
        locationCity: data.locationCity || null,
        locationState: data.locationState || null,
        brand: data.brand || null,
        model: data.model || null,
        images: data.images || null,
        intelligence: data.intelligence || null,
      },
    });
  },

  async update(id, data) {
    const updateData = { ...data };
    if (updateData.quantity !== undefined) updateData.quantity = Number(updateData.quantity);
    if (updateData.unitPrice !== undefined) updateData.unitPrice = Number(updateData.unitPrice);
    if (updateData.listingPrice !== undefined) updateData.listingPrice = Number(updateData.listingPrice);
    if (updateData.minPrice !== undefined) updateData.minPrice = Number(updateData.minPrice);
    if (updateData.originalPrice !== undefined) updateData.originalPrice = Number(updateData.originalPrice);
    if (updateData.moq !== undefined) updateData.moq = Number(updateData.moq);

    return await db.inventoryItem.update({
      where: { id },
      data: updateData,
    });
  },

  async updateStatus(id, status) {
    return await db.inventoryItem.update({
      where: { id },
      data: { status },
    });
  },

  async delete(id) {
    return await db.inventoryItem.delete({
      where: { id },
    });
  },

  async decrementQuantity(id, qtyToDeduct) {
    const item = await db.inventoryItem.findUnique({ where: { id } });
    if (!item) return null;
    const remaining = Math.max(0, item.quantity - qtyToDeduct);
    return await db.inventoryItem.update({
      where: { id },
      data: {
        quantity: remaining,
        status: remaining === 0 ? 'SOLD' : item.status,
      },
    });
  },
};

export default inventoryRepository;
