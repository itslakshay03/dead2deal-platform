import { db } from '../config/db.js';
import { units } from '../utils/plural.js';

const DAY = 24 * 60 * 60 * 1000;
const daysSince = (value) => (value ? Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / DAY)) : 0);

/**
 * GET /api/seller/dashboard
 *
 * Everything the seller dashboard shows, counted for the signed-in seller only. No estimates,
 * no projections: each number is a count or a sum from this seller's own rows.
 */
export async function getSellerDashboard(req, res, next) {
  try {
    const sellerId = req.user.id;

    const [listings, rfqs, offers, orders] = await Promise.all([
      db.inventoryItem.findMany({
        where: { sellerId },
        select: { id: true, title: true, productName: true, category: true, quantity: true, unitPrice: true, listingPrice: true, status: true, listedAt: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      }),
      db.rFQ.findMany({
        where: { sellerId },
        select: { id: true, inventoryItemId: true, quantity: true, requestedPrice: true, status: true, createdAt: true, buyer: { select: { name: true, company: { select: { companyName: true } } } } },
        orderBy: { createdAt: 'desc' },
      }),
      db.offer.findMany({
        where: { rfq: { sellerId } },
        select: { id: true, amount: true, quantity: true, status: true, createdAt: true },
      }),
      db.order.findMany({
        where: { sellerId },
        select: { id: true, inventoryItemId: true, quantity: true, totalAmount: true, status: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const priceOf = (item) => Number(item.listingPrice ?? item.unitPrice ?? 0);
    const activeListings = listings.filter((l) => l.status === 'ACTIVE');

    const listingStats = {
      total: listings.length,
      active: activeListings.length,
      draft: listings.filter((l) => l.status === 'DRAFT').length,
      sold: listings.filter((l) => l.status === 'SOLD').length,
      unitsAvailable: activeListings.reduce((sum, l) => sum + Number(l.quantity || 0), 0),
      listedValue: activeListings.reduce((sum, l) => sum + priceOf(l) * Number(l.quantity || 0), 0),
    };

    const rfqsByListing = rfqs.reduce((acc, rfq) => {
      acc[rfq.inventoryItemId] = (acc[rfq.inventoryItemId] || 0) + 1;
      return acc;
    }, {});

    const enquiryStats = {
      enquiries: rfqs.length,
      enquiriesLast30Days: rfqs.filter((r) => daysSince(r.createdAt) <= 30).length,
      offers: offers.length,
      offersAwaitingReply: offers.filter((o) => o.status === 'SUBMITTED' || o.status === 'COUNTER_OFFER').length,
    };

    const countedOrders = orders.filter((o) => o.status !== 'CANCELLED');
    const orderStats = {
      total: orders.length,
      active: orders.filter((o) => o.status === 'PROCESSING' || o.status === 'IN_TRANSIT').length,
      completed: orders.filter((o) => o.status === 'COMPLETED' || o.status === 'DELIVERED').length,
      revenue: countedOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
      unitsSold: countedOrders.reduce((sum, o) => sum + Number(o.quantity || 0), 0),
    };

    // Listings that need attention, with the reason spelled out.
    const needsAttention = activeListings
      .map((listing) => {
        const age = daysSince(listing.listedAt || listing.createdAt);
        const enquiries = rfqsByListing[listing.id] || 0;
        const reasons = [];
        if (age >= 45) reasons.push(`listed ${age} days ago`);
        if (enquiries === 0) reasons.push('no enquiries yet');
        return {
          id: listing.id,
          title: listing.title || listing.productName,
          ageInDays: age,
          enquiries,
          quantity: Number(listing.quantity || 0),
          askingPrice: priceOf(listing),
          reasons,
        };
      })
      .filter((listing) => listing.reasons.length > 0)
      .sort((a, b) => b.ageInDays - a.ageInDays)
      .slice(0, 5);

    const titleOf = (id) => {
      const listing = listings.find((l) => l.id === id);
      return listing ? listing.title || listing.productName : 'a removed listing';
    };

    const recentActivity = [
      ...rfqs.slice(0, 5).map((rfq) => ({
        type: 'ENQUIRY',
        at: rfq.createdAt,
        title: `Enquiry for ${units(rfq.quantity)} of ${titleOf(rfq.inventoryItemId)}`,
        detail: `${rfq.buyer?.company?.companyName || rfq.buyer?.name || 'A buyer'} offered ₹${Number(rfq.requestedPrice || 0).toLocaleString('en-IN')}/unit`,
        status: rfq.status,
      })),
      ...orders.slice(0, 5).map((order) => ({
        type: 'ORDER',
        at: order.createdAt,
        title: `Order for ${units(order.quantity)} of ${titleOf(order.inventoryItemId)}`,
        detail: `₹${Number(order.totalAmount || 0).toLocaleString('en-IN')} total`,
        status: order.status,
      })),
    ]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 6);

    // Per-category and per-month breakdowns, both counted from this seller's own rows.
    const byCategoryMap = new Map();
    for (const listing of listings) {
      const key = listing.category || 'Uncategorised';
      const row = byCategoryMap.get(key) || { category: key, listings: 0, unitsAvailable: 0, listedValue: 0, enquiries: 0, orders: 0, revenue: 0 };
      row.listings += 1;
      if (listing.status === 'ACTIVE') {
        row.unitsAvailable += Number(listing.quantity || 0);
        row.listedValue += priceOf(listing) * Number(listing.quantity || 0);
      }
      byCategoryMap.set(key, row);
    }
    const listingCategory = (id) => (listings.find((l) => l.id === id) || {}).category || 'Uncategorised';
    for (const rfq of rfqs) byCategoryMap.get(listingCategory(rfq.inventoryItemId)).enquiries += 1;
    for (const order of countedOrders) {
      const row = byCategoryMap.get(listingCategory(order.inventoryItemId));
      row.orders += 1;
      row.revenue += Number(order.totalAmount || 0);
    }

    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      start.setMonth(start.getMonth() - i);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      const within = (d) => new Date(d) >= start && new Date(d) < end;
      months.push({
        month: start.toLocaleDateString('en-IN', { month: 'short' }),
        enquiries: rfqs.filter((r) => within(r.createdAt)).length,
        orders: countedOrders.filter((o) => within(o.createdAt)).length,
        revenue: countedOrders.filter((o) => within(o.createdAt)).reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
      });
    }

    res.status(200).json({
      success: true,
      sellerId,
      byCategory: [...byCategoryMap.values()].sort((a, b) => b.listedValue - a.listedValue),
      monthly: months,
      listingStats,
      enquiryStats,
      orderStats,
      needsAttention,
      recentActivity,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
}

export default { getSellerDashboard };
