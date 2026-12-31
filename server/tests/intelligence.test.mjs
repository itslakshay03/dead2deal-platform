import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties, uniqueEmail } from './helpers.mjs';
import { prisma, disconnectDatabase } from '../src/config/db.js';

let ctx;
let api;

before(async () => {
  ctx = await startTestServer();
  api = makeApi(ctx.baseUrl);
});

after(async () => {
  await ctx.close();
  await disconnectDatabase();
});

test('listing intelligence is computed from real activity and shows its reasons', async () => {
  const parties = await seedParties(api, { quantity: 20, unitPrice: 5000 });

  // A category unique to this test, so the buyer who enquires is the only one with history
  // in it. Without that, hundreds of accumulated test buyers make the ranking a lottery.
  const uniqueCategory = `Industrial Machinery ${Date.now()}`;
  await prisma.inventoryItem.update({ where: { id: parties.itemId }, data: { category: uniqueCategory } });

  // A real buyer enquires about this exact listing.
  const rfq = await api('POST', '/rfqs', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity: 10, requestedPrice: 4800 },
  });
  assert.equal(rfq.status, 201, JSON.stringify(rfq.body));

  // Ask for a wide page: the database holds hundreds of test buyers, so the buyer who
  // enquired may not be in the default top 8.
  const res = await api('GET', `/inventory/${parties.itemId}/intelligence`, { token: parties.sellerToken });
  assert.equal(res.status, 200, JSON.stringify(res.body));

  const { intelligence, matches } = res.body;

  // Real, not stored: these come from the listing and its history.
  assert.equal(intelligence.quantityAvailable, 20);
  assert.equal(intelligence.askingPrice, 5000);
  assert.equal(typeof intelligence.ageInDays, 'number');
  assert.equal(intelligence.demand.enquiries, 1);
  assert.ok(['Low', 'Medium', 'High'].includes(intelligence.deadStockRisk));
  assert.ok(Array.isArray(intelligence.reasons) && intelligence.reasons.length > 0);
  assert.match(intelligence.reasons.join(' '), /1 enquiry/i);

  // Buyer matching returns the factors behind each score, not just a number.
  assert.ok(Array.isArray(matches.buyers));
  const matched = matches.buyers.find((b) => b.buyerId === parties.buyerId);
  assert.ok(matched, 'the buyer who enquired should be matched');
  assert.ok(matched.score > 0);
  for (const factor of ['category', 'quantity', 'price', 'location', 'demand']) {
    assert.ok(matched.factors[factor], `missing factor ${factor}`);
    assert.equal(typeof matched.factors[factor].score, 'number');
    assert.ok(matched.factors[factor].detail, `factor ${factor} needs a human explanation`);
  }
  assert.equal(matches.basedOn.buyersConsidered > 0, true);
});

test('another seller cannot read someone else\'s listing intelligence', async () => {
  const parties = await seedParties(api, { quantity: 5, unitPrice: 1000 });

  const otherEmail = uniqueEmail('other-seller');
  const other = await api('POST', '/auth/register', {
    body: { email: otherEmail, password: 'SellerPass123!', name: 'Other Seller', role: 'SELLER' },
  });
  assert.equal(other.status, 201);

  const res = await api('GET', `/inventory/${parties.itemId}/intelligence`, { token: other.body.accessToken });
  assert.equal(res.status, 403);
});

test('a buyer cannot read listing intelligence', async () => {
  const parties = await seedParties(api, { quantity: 5, unitPrice: 1000 });
  const res = await api('GET', `/inventory/${parties.itemId}/intelligence`, { token: parties.buyerToken });
  assert.equal(res.status, 403);
});

test('ageing comes from the listing date in the database', async () => {
  const parties = await seedParties(api, { quantity: 3, unitPrice: 700 });
  const longAgo = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000);
  await prisma.inventoryItem.update({ where: { id: parties.itemId }, data: { listedAt: longAgo } });

  const res = await api('GET', `/inventory/${parties.itemId}/intelligence`, { token: parties.sellerToken });
  assert.equal(res.status, 200);
  assert.ok(res.body.intelligence.ageInDays >= 99, `expected ~100 days, got ${res.body.intelligence.ageInDays}`);
  assert.equal(res.body.intelligence.deadStockRisk, 'High');
});

test('the seller dashboard counts only this seller\'s own rows', async () => {
  const parties = await seedParties(api, { quantity: 10, unitPrice: 2000 });

  // A real enquiry and a real order for this seller.
  await api('POST', '/rfqs', { token: parties.buyerToken, body: { inventoryItemId: parties.itemId, quantity: 4, requestedPrice: 1900 } });
  const order = await api('POST', '/orders', { token: parties.buyerToken, body: { inventoryItemId: parties.itemId, quantity: 2, shippingAddress: 'Plot 4, Noida, 201301' } });
  assert.equal(order.status, 201);

  const res = await api('GET', '/seller/dashboard', { token: parties.sellerToken });
  assert.equal(res.status, 200, JSON.stringify(res.body));

  assert.equal(res.body.listingStats.total, 1);
  assert.equal(res.body.listingStats.active, 1);
  assert.equal(res.body.listingStats.unitsAvailable, 8, 'stock after the order');
  assert.equal(res.body.enquiryStats.enquiries, 1);
  assert.equal(res.body.orderStats.total, 1);
  assert.equal(res.body.orderStats.revenue, 4000, '2 units at 2000');

  // Every figure must be a real count for this seller, and nothing else's rows leak in.
  const dbOrders = await prisma.order.count({ where: { sellerId: parties.sellerId } });
  assert.equal(res.body.orderStats.total, dbOrders);

  assert.ok(Array.isArray(res.body.byCategory));
  assert.ok(Array.isArray(res.body.monthly));
  assert.equal(res.body.monthly.length, 6);
});

test('a buyer cannot read the seller dashboard', async () => {
  const parties = await seedParties(api, { quantity: 3, unitPrice: 500 });
  const res = await api('GET', '/seller/dashboard', { token: parties.buyerToken });
  assert.equal(res.status, 403);
});
