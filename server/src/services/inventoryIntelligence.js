import { db } from '../config/db.js';

const DAY = 24 * 60 * 60 * 1000;
const daysBetween = (from, to = new Date()) => Math.max(0, Math.floor((to.getTime() - new Date(from).getTime()) / DAY));

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const label = (score) => (score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low');

/**
 * Inventory intelligence for one listing, computed from what actually happened on the
 * platform: how long it has sat, how many RFQs and orders it drew, what comparable listings
 * ask, and who has bought or asked for this category before.
 *
 * Nothing here is stored on the listing, and nothing is invented: every figure comes from
 * PostgreSQL at request time.
 */
export async function computeInventoryIntelligence(item) {
  const listedAt = item.listedAt || item.createdAt;
  const ageInDays = daysBetween(listedAt);
  const price = Number(item.listingPrice ?? item.unitPrice ?? 0);

  const [rfqs, orders, comparables] = await Promise.all([
    db.rFQ.findMany({
      where: { inventoryItemId: item.id },
      select: { quantity: true, requestedPrice: true, status: true, createdAt: true },
    }),
    db.order.findMany({
      where: { inventoryItemId: item.id },
      select: { quantity: true, totalAmount: true, status: true, createdAt: true },
    }),
    db.inventoryItem.findMany({
      where: { category: item.category, status: 'ACTIVE', id: { not: item.id } },
      select: { unitPrice: true, listingPrice: true },
      take: 200,
    }),
  ]);

  const recentRfqs = rfqs.filter((r) => daysBetween(r.createdAt) <= 30);
  const unitsSold = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + Number(o.quantity || 0), 0);

  const comparablePrices = comparables
    .map((c) => Number(c.listingPrice ?? c.unitPrice ?? 0))
    .filter((n) => n > 0)
    .sort((a, b) => a - b);

  const median = comparablePrices.length
    ? comparablePrices[Math.floor(comparablePrices.length / 2)]
    : null;

  const suggestedPriceBand = median
    ? { low: Math.round(median * 0.85), high: Math.round(median * 1.15), comparableCount: comparablePrices.length, basis: 'median of active listings in this category' }
    : { low: null, high: null, comparableCount: 0, basis: 'no comparable active listings yet' };

  // Demand: recent interest, weighted against how long the listing has existed.
  const interest = recentRfqs.length * 2 + orders.length * 3;
  const demandScore = clamp(interest === 0 ? 10 : 25 + interest * 12);

  // Dead-stock risk: old, quiet, and priced above the category median.
  const riskPoints =
    (ageInDays >= 90 ? 40 : ageInDays >= 45 ? 25 : ageInDays >= 21 ? 12 : 0) +
    (rfqs.length === 0 ? 30 : rfqs.length === 1 ? 15 : 0) +
    (median && price > median * 1.15 ? 20 : 0) +
    (unitsSold === 0 ? 10 : 0);
  const deadStockRisk = riskPoints >= 55 ? 'High' : riskPoints >= 30 ? 'Medium' : 'Low';

  const reasons = [];
  if (ageInDays >= 45) reasons.push(`Listed ${ageInDays} days ago.`);
  if (rfqs.length === 0) reasons.push('No buyer has enquired yet.');
  else reasons.push(`${rfqs.length} enquiry${rfqs.length === 1 ? '' : 'ies'} so far (${recentRfqs.length} in the last 30 days).`);
  if (orders.length > 0) reasons.push(`${orders.length} order${orders.length === 1 ? '' : 's'}, ${unitsSold} units sold.`);
  if (median && price > median * 1.15) reasons.push('Asking price is more than 15% above the category median.');
  if (median && price < median * 0.85) reasons.push('Asking price is below the category median, which should move faster.');

  return {
    ageInDays,
    listedAt,
    quantityAvailable: Number(item.quantity || 0),
    askingPrice: price,
    demand: {
      score: demandScore,
      level: label(demandScore),
      enquiries: rfqs.length,
      enquiriesLast30Days: recentRfqs.length,
      orders: orders.length,
      unitsSold,
    },
    deadStockRisk,
    riskPoints,
    suggestedPriceBand,
    recoveryOpportunity: deadStockRisk === 'High' ? 'High' : deadStockRisk === 'Medium' ? 'Medium' : 'Low',
    reasons,
    computedAt: new Date().toISOString(),
  };
}

/**
 * Buyer matches for a listing, scored from real buyer history and returning the factors so
 * the seller can see why a buyer ranked where they did.
 */
export async function computeBuyerMatches(item, { limit = 8 } = {}) {
  const price = Number(item.listingPrice ?? item.unitPrice ?? 0);
  // Only buyers with at least one enquiry or order are worth scoring: a match against an
  // account that has never asked for anything is noise, not a lead.
  const buyers = await db.user.findMany({
    where: {
      role: 'BUYER',
      status: 'ACTIVE',
      OR: [{ buyerRfqs: { some: {} } }, { buyerOrders: { some: {} } }],
    },
    orderBy: { createdAt: 'desc' },
    include: {
      company: true,
      buyerRfqs: { include: { inventoryItem: { select: { category: true } } }, take: 100, orderBy: { createdAt: 'desc' } },
      buyerOrders: { include: { inventoryItem: { select: { category: true } } }, take: 100, orderBy: { createdAt: 'desc' } },
    },
    take: 500,
  });

  const scored = buyers.map((buyer) => {
    const categoryRfqs = buyer.buyerRfqs.filter((r) => r.inventoryItem?.category === item.category);
    const categoryOrders = buyer.buyerOrders.filter((o) => o.inventoryItem?.category === item.category);
    const categoryActivity = categoryRfqs.length + categoryOrders.length;

    // Category fit: have they asked for or bought this category before?
    const categoryScore = clamp(categoryActivity === 0 ? 15 : 40 + categoryActivity * 15);

    // Quantity fit: is their usual order size in the same league as this lot?
    const quantities = [...buyer.buyerRfqs.map((r) => Number(r.quantity || 0)), ...buyer.buyerOrders.map((o) => Number(o.quantity || 0))].filter((n) => n > 0);
    const typicalQuantity = quantities.length ? Math.round(quantities.reduce((a, b) => a + b, 0) / quantities.length) : null;
    const quantityScore = typicalQuantity
      ? clamp(100 - Math.min(100, (Math.abs(typicalQuantity - Number(item.quantity || 0)) / Math.max(typicalQuantity, Number(item.quantity || 0))) * 100))
      : 35;

    // Price fit: what they have offered or paid, against this asking price.
    const prices = [...buyer.buyerRfqs.map((r) => Number(r.requestedPrice || 0)), ...buyer.buyerOrders.map((o) => Number(o.totalAmount || 0) / Math.max(1, Number(o.quantity || 1)))].filter((n) => n > 0);
    const typicalPrice = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
    const priceScore = typicalPrice && price > 0
      ? clamp(100 - Math.min(100, (Math.abs(typicalPrice - price) / price) * 100))
      : 35;

    // Location fit: same city beats same state beats unknown.
    const buyerCity = (buyer.company?.city || '').toLowerCase();
    const buyerState = (buyer.company?.state || '').toLowerCase();
    const itemCity = (item.locationCity || '').toLowerCase();
    const itemState = (item.locationState || '').toLowerCase();
    const locationScore = buyerCity && itemCity && buyerCity === itemCity ? 100 : buyerState && itemState && buyerState === itemState ? 70 : buyerCity || buyerState ? 45 : 30;

    // Demand fit: how active they are right now.
    const recentActivity = [...buyer.buyerRfqs, ...buyer.buyerOrders].filter((r) => daysBetween(r.createdAt) <= 90).length;
    const demandScore = clamp(recentActivity === 0 ? 20 : 30 + recentActivity * 15);

    const score = clamp(
      categoryScore * 0.3 + quantityScore * 0.2 + priceScore * 0.2 + locationScore * 0.15 + demandScore * 0.15
    );

    return {
      buyerId: buyer.id,
      name: buyer.name || `${buyer.firstName || ''} ${buyer.lastName || ''}`.trim() || buyer.email,
      company: buyer.company?.companyName || null,
      city: buyer.company?.city || null,
      score,
      factors: {
        category: { score: categoryScore, label: label(categoryScore), detail: `${categoryActivity} past enquir${categoryActivity === 1 ? 'y' : 'ies'} in ${item.category}` },
        quantity: { score: quantityScore, label: label(quantityScore), detail: typicalQuantity ? `usually orders about ${typicalQuantity} units` : 'no order history yet' },
        price: { score: priceScore, label: label(priceScore), detail: typicalPrice ? `usually around ₹${Math.round(typicalPrice).toLocaleString('en-IN')}/unit` : 'no price history yet' },
        location: { score: locationScore, label: label(locationScore), detail: buyer.city ? `${buyer.city}${buyer.company?.state ? `, ${buyer.company.state}` : ''}` : 'location unknown' },
        demand: { score: demandScore, label: label(demandScore), detail: `${recentActivity} enquir${recentActivity === 1 ? 'y' : 'ies'} in the last 90 days` },
      },
    };
  });

  const matches = scored
    .filter((match) => match.score >= 35)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return {
    buyers: matches,
    basedOn: {
      buyersConsidered: buyers.length,
      buyersWithHistory: scored.filter((m) => m.factors.category.score > 15).length,
      weights: { category: 0.3, quantity: 0.2, price: 0.2, location: 0.15, demand: 0.15 },
    },
  };
}

export default { computeInventoryIntelligence, computeBuyerMatches };
