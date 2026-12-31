import { db } from '../config/db.js';

/**
 * Public platform numbers.
 *
 * These are counted from the database on every request. The landing page used to show
 * invented marketing figures ("2,500+ businesses", "₹850Cr+ listed", "78% recovery");
 * anything the platform cannot count, it no longer claims.
 */
export async function getPublicStats(_req, res, next) {
  try {
    const [verifiedBusinesses, activeListings, categories, cities, completedDeals, valueAgg] =
      await Promise.all([
        // A suspended account is not a verified business on the storefront, whatever its company
        // record says: the count used to keep including it after suspension.
        db.company.count({ where: { isVerified: true, members: { some: { status: 'ACTIVE' } } } }),
        db.inventoryItem.count({ where: { status: 'ACTIVE' } }),
        db.inventoryItem.findMany({ where: { status: 'ACTIVE' }, distinct: ['category'], select: { category: true } }),
        db.inventoryItem.findMany({
          where: { status: 'ACTIVE', locationCity: { not: null } },
          distinct: ['locationCity'],
          select: { locationCity: true },
        }),
        db.order.count({ where: { status: { in: ['DELIVERED', 'COMPLETED'] } } }),
        db.inventoryItem.aggregate({
          where: { status: 'ACTIVE' },
          _sum: { quantity: true },
        }),
      ]);

    // Listed value = quantity x asking price, summed. Prisma cannot multiply columns in an
    // aggregate, so the rows are summed here; the active catalogue is small enough for that.
    const priced = await db.inventoryItem.findMany({
      where: { status: 'ACTIVE' },
      select: { quantity: true, listingPrice: true, unitPrice: true },
    });
    const inventoryValueListed = priced.reduce((total, item) => {
      const price = Number(item.listingPrice ?? item.unitPrice ?? 0);
      return total + price * Number(item.quantity || 0);
    }, 0);

    const byCategory = await db.inventoryItem.groupBy({
      by: ['category'],
      where: { status: 'ACTIVE' },
      _count: { _all: true },
    });

    res.status(200).json({
      success: true,
      stats: {
        verifiedBusinesses,
        activeListings,
        categories: categories.length,
        cities: cities.length,
        completedDeals,
        unitsListed: Number(valueAgg._sum.quantity || 0),
        inventoryValueListed: Math.round(inventoryValueListed * 100) / 100,
        // Per-category active listing counts, so the landing page grid stops inventing them.
        listingsByCategory: byCategory.reduce((acc, row) => {
          acc[row.category] = row._count._all;
          return acc;
        }, {}),
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}
