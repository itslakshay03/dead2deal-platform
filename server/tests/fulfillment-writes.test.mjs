import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { startTestServer, makeApi, seedParties, uniqueEmail } from './helpers.mjs';
import { prisma, disconnectDatabase } from '../src/config/db.js';

/**
 * The dispatch record belongs to the seller.
 *
 * fulfillmentStatus, carrier and trackingNumber are what the seller says left the warehouse, and
 * they are the evidence a dispute turns on: "it was delivered" is the seller's claim, not the
 * buyer's. They used to be written before the role check ran - the check only fires when the
 * request also moves `status` - so a buyer could PATCH /orders/:id/status with nothing but
 * {"fulfillmentStatus":"DELIVERED"} and get a 200 with the field saved. A refused request must
 * write nothing at all: not the fields, not a status event.
 */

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

async function makeAdmin() {
  const email = uniqueEmail('dispatchadmin');
  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash('AdminPass123!', 10),
      name: 'Order Desk',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  const login = await api('POST', '/auth/login', { body: { email, password: 'AdminPass123!', portal: 'admin' } });
  assert.equal(login.status, 200, JSON.stringify(login.body));
  return login.body.accessToken;
}

const placeOrder = async (parties, quantity = 1) =>
  api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity, shippingAddress: 'Plot 8, Sector 62, Noida, 201309' },
  });

const dispatchRecord = (order) => ({
  fulfillmentStatus: order.fulfillmentStatus ?? null,
  carrier: order.carrier ?? null,
  trackingNumber: order.trackingNumber ?? null,
});

test('a buyer cannot write the dispatch fields, and a refused request saves nothing', async () => {
  const parties = await seedParties(api, { quantity: 3, unitPrice: 500 });
  const placed = await placeOrder(parties);
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  const id = placed.body.order.id;

  const before_ = await prisma.orderStatusEvent.count({ where: { orderId: id } });

  const attempt = await api('PATCH', `/orders/${id}/status`, {
    token: parties.buyerToken,
    body: { fulfillmentStatus: 'DELIVERED', carrier: 'Blue Dart', trackingNumber: 'AWB-BUYER-1' },
  });
  assert.equal(attempt.status, 403, `a buyer writing the dispatch fields must be refused: ${JSON.stringify(attempt.body)}`);

  const stored = await prisma.order.findUnique({ where: { id } });
  assert.deepEqual(dispatchRecord(stored), { fulfillmentStatus: null, carrier: null, trackingNumber: null },
    'nothing from a refused request may be stored');
  assert.equal(stored.status, 'PROCESSING');
  assert.equal(await prisma.orderStatusEvent.count({ where: { orderId: id } }), before_,
    'a refused request writes no status event');
});

test('a buyer cannot mark an order delivered on its own, with no status in the request', async () => {
  const parties = await seedParties(api, { quantity: 2, unitPrice: 700 });
  const placed = await placeOrder(parties);
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  const id = placed.body.order.id;

  const attempt = await api('PATCH', `/orders/${id}/status`, {
    token: parties.buyerToken,
    body: { fulfillmentStatus: 'DELIVERED' },
  });
  assert.equal(attempt.status, 403, `fulfillmentStatus alone must be refused too: ${JSON.stringify(attempt.body)}`);

  const stored = await prisma.order.findUnique({ where: { id } });
  assert.equal(stored.fulfillmentStatus, null);
  assert.equal(stored.status, 'PROCESSING');
});

test('the seller still writes the dispatch fields', async () => {
  const parties = await seedParties(api, { quantity: 2, unitPrice: 700 });
  const placed = await placeOrder(parties);
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  const id = placed.body.order.id;

  const saved = await api('PATCH', `/orders/${id}/status`, {
    token: parties.sellerToken,
    body: { fulfillmentStatus: 'DELIVERED', carrier: 'Blue Dart', trackingNumber: 'AWB-SELLER-1' },
  });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));

  const stored = await prisma.order.findUnique({ where: { id } });
  assert.deepEqual(dispatchRecord(stored), {
    fulfillmentStatus: 'DELIVERED',
    carrier: 'Blue Dart',
    trackingNumber: 'AWB-SELLER-1',
  });
});

test('the order desk still writes the dispatch fields', async () => {
  const parties = await seedParties(api, { quantity: 2, unitPrice: 700 });
  const placed = await placeOrder(parties);
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  const id = placed.body.order.id;

  const adminToken = await makeAdmin();
  const saved = await api('PATCH', `/orders/${id}/status`, {
    token: adminToken,
    body: { fulfillmentStatus: 'DELIVERED', carrier: 'Delhivery', trackingNumber: 'AWB-DESK-1' },
  });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));

  const stored = await prisma.order.findUnique({ where: { id } });
  assert.deepEqual(dispatchRecord(stored), {
    fulfillmentStatus: 'DELIVERED',
    carrier: 'Delhivery',
    trackingNumber: 'AWB-DESK-1',
  });
});

test('the buyer can still confirm receipt', async () => {
  const parties = await seedParties(api, { quantity: 2, unitPrice: 700 });
  const placed = await placeOrder(parties);
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  const id = placed.body.order.id;

  // The seller shipped it and the buyer has the goods: the buyer's own move is COMPLETED.
  await prisma.order.update({ where: { id }, data: { status: 'DELIVERED', fulfillmentStatus: 'DELIVERED' } });

  const completed = await api('PATCH', `/orders/${id}/status`, {
    token: parties.buyerToken,
    body: { status: 'COMPLETED' },
  });
  assert.equal(completed.status, 200, JSON.stringify(completed.body));

  const stored = await prisma.order.findUnique({ where: { id } });
  assert.equal(stored.status, 'COMPLETED');
});
