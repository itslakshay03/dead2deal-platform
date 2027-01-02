import { db } from '../config/db.js';
import { PUBLIC_USER_SELECT } from '../utils/userSelect.js';

// A search of only spaces is not a search: it filters on nothing and would return zero
// rows, so it is trimmed to an empty term and dropped before it reaches the query.
const normalizeSearch = (search) => (typeof search === 'string' ? search.trim() : '');

// Case-insensitive search across the fields a buyer or seller would type.
const SEARCH_FIELDS = (search) => [
  { title: { contains: search, mode: 'insensitive' } },
  { productName: { contains: search, mode: 'insensitive' } },
  { description: { contains: search, mode: 'insensitive' } },
  { brand: { contains: search, mode: 'insensitive' } },
];

export const inventoryRepository = {
  async findSellerInventory({ sellerId, status, category, condition, search, skip = 0, limit = 20 } = {}) {
    const where = {
      ...(sellerId ? { sellerId } : {}),
      ...(status ? { status } : {}),
      ...(category ? { category } : {}),
      ...(condition ? { condition } : {}),
      ...(normalizeSearch(search) ? { OR: SEARCH_FIELDS(normalizeSearch(search)) } : {}),
    };

    const [items, total] = await Promise.all([
      db.inventoryItem.findMany({
        where,
        skip,
        take: limit,
        // The admin catalogue shows who owns each listing, so the seller comes along. Only
        // the fields an operator needs: never the password hash or refresh tokens.
        include: {
          seller: { select: { id: true, name: true, email: true, status: true } },
        },
      }),
      db.inventoryItem.count({ where }),
    ]);

    return { items, total };
  },

  async findMarketplaceProducts({
    category,
    categories,
    condition,
    conditions,
    location,
    verifiedOnly,
    search,
    sort,
    minPrice,
    maxPrice,
    minQuantity,
    maxQuantity,
    sellerId,
    skip = 0,
    limit = 20,
  } = {}) {
    // A filter may name several values. They used to be a single value each, so choosing two
    // categories sent the first one and quietly narrowed the result.
    const categoryList = (categories && categories.length ? categories : (category ? [category] : null));
    const conditionList = (conditions && conditions.length ? conditions : (condition ? [condition] : null));
    // "Bengaluru, KA" from an older link still works: the city is what the listing stores.
    const city = location ? String(location).split(',')[0].trim() : null;

    const where = {
      status: 'ACTIVE',
      ...(categoryList ? { category: { in: categoryList } } : {}),
      ...(conditionList ? { condition: { in: conditionList } } : {}),
      ...(city ? { locationCity: { contains: city, mode: 'insensitive' } } : {}),
      ...(verifiedOnly ? { seller: { company: { isVerified: true } } } : {}),
      ...(sellerId ? { sellerId } : {}),
      ...(normalizeSearch(search) ? { OR: SEARCH_FIELDS(normalizeSearch(search)) } : {}),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? {
            unitPrice: {
              ...(minPrice !== undefined ? { gte: minPrice } : {}),
              ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
            },
          }
        : {}),
      ...(minQuantity !== undefined || maxQuantity !== undefined
        ? {
            quantity: {
              ...(minQuantity !== undefined ? { gte: minQuantity } : {}),
              ...(maxQuantity !== undefined ? { lte: maxQuantity } : {}),
            },
          }
        : {}),
    };

    // Every sort ends with id so paging is stable when several rows share a price or date.
    const ORDER_BY = {
      'price-asc': [{ unitPrice: 'asc' }, { id: 'asc' }],
      'price-desc': [{ unitPrice: 'desc' }, { id: 'asc' }],
      'quantity-desc': [{ quantity: 'desc' }, { id: 'asc' }],
      'quantity-asc': [{ quantity: 'asc' }, { id: 'asc' }],
      newest: [{ listedAt: 'desc' }, { id: 'asc' }],
      oldest: [{ listedAt: 'asc' }, { id: 'asc' }],
      relevance: [{ listedAt: 'desc' }, { id: 'asc' }],
    };

    const SEARCH = normalizeSearch(search);
    const wantsRelevance = SEARCH && (!sort || sort === 'relevance');

    // Relevance used to be plain recency, so a search for "pump" put a ball valve listed an hour
    // ago above a pump listed last week. With a search term the matches are ranked by where the
    // term lands - title, then brand, then the rest - and only then by recency. The catalogue is
    // small enough to rank in memory; a bigger one would need a search index.
    if (wantsRelevance) {
      const needle = SEARCH.toLowerCase();
      const matches = await db.inventoryItem.findMany({
        where,
        include: { seller: { select: { id: true, name: true, company: { select: { companyName: true, city: true, isVerified: true } } } } },
      });
      const score = (item) => {
        const title = String(item.title || item.productName || '').toLowerCase();
        const brand = String(item.brand || '').toLowerCase();
        if (title === needle) return 0;
        if (title.startsWith(needle)) return 1;
        if (title.includes(needle)) return 2;
        if (brand.includes(needle)) return 3;
        return 4;
      };
      const ranked = matches
        .map((item) => ({ item, rank: score(item) }))
        .sort((a, b) => a.rank - b.rank || new Date(b.item.listedAt || 0) - new Date(a.item.listedAt || 0) || String(a.item.id).localeCompare(String(b.item.id)))
        .map((entry) => entry.item);
      return { items: ranked.slice(skip, skip + limit), total: ranked.length };
    }

    const [items, total] = await Promise.all([
      db.inventoryItem.findMany({
        where,
        skip,
        take: limit,
        orderBy: ORDER_BY[sort] || ORDER_BY.relevance,
        include: { seller: { select: { id: true, name: true, company: { select: { companyName: true, city: true, isVerified: true } } } } },
      }),
      db.inventoryItem.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id, { includeSeller = true } = {}) {
    return await db.inventoryItem.findUnique({
      where: { id },
      include: includeSeller ? { seller: { select: PUBLIC_USER_SELECT } } : undefined,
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
        // The GST classification the invoice line needs; the create whitelist dropped it, so the
        // form's value never reached the database.
        hsnCode: data.hsnCode || null,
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

    // One price, two columns. `unitPrice` is what the marketplace and the product page show;
    // `listingPrice` is what the order path charges (`listingPrice ?? unitPrice`). Create writes
    // both from the same number, but an edit wrote only the one the seller's form sent, so after a
    // price change the buyer was shown the new price and charged the old one: raising a price
    // short-changed the seller, lowering it overcharged the buyer. Whichever column the caller
    // sends, both are set to it.
    if (updateData.unitPrice !== undefined && updateData.listingPrice === undefined) {
      updateData.listingPrice = updateData.unitPrice;
    } else if (updateData.listingPrice !== undefined && updateData.unitPrice === undefined) {
      updateData.unitPrice = updateData.listingPrice;
    }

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
};

export default inventoryRepository;
