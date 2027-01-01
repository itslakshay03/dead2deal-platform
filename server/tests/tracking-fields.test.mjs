import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { startTestServer, makeApi, seedParties, uniqueEmail } from './helpers.mjs';
import { prisma, disconnectDatabase } from '../src/config/db.js';

/**
 * Tracking text on an order is plain text, and a seller can clear a number they entered wrongly.
 *
 * The listing form refuses markup ("Title cannot contain HTML."); the dispatch form used to store
 * whatever it was given, and once a tracking number was set, null and "" were both rejected.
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
  const email = uniqueEmail('trackadmin');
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

test('markup in the tracking number or carrier is refused, and nothing is stored', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 500 });
  const order = await placeOrder(parties, 1);
  assert.equal(order.status, 201, JSON.stringify(order.body));

  const htmlTracking = await api('PATCH', `/orders/${order.body.order.id}/status`, {
    token: parties.sellerToken,
    body: { status: 'IN_TRANSIT', trackingNumber: '<img src=x onerror=alert(1)>', carrier: 'Blue Dart' },
  });
  assert.equal(htmlTracking.status, 400, JSON.stringify(htmlTracking.body));
  assert.match(String(htmlTracking.body.message), /HTML/i);

  const htmlCarrier = await api('PATCH', `/orders/${order.body.order.id}/status`, {
    token: parties.sellerToken,
    body: { trackingNumber: 'AWB123456', carrier: '<b>Blue Dart</b>' },
  });
  assert.equal(htmlCarrier.status, 400, JSON.stringify(htmlCarrier.body));
  assert.match(String(htmlCarrier.body.message), /HTML/i);

  const stored = await prisma.order.findUnique({ where: { id: order.body.order.id } });
  assert.equal(stored.trackingNumber, null);
  assert.equal(stored.carrier, null);
  assert.equal(stored.status, 'PROCESSING', 'a refused request changes nothing');
});

test('a seller can clear tracking that was entered wrongly, before delivery', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 500 });
  const order = await placeOrder(parties, 1);
  assert.equal(order.status, 201, JSON.stringify(order.body));

  const set = await api('PATCH', `/orders/${order.body.order.id}/status`, {
    token: parties.sellerToken,
    body: { trackingNumber: 'AWB-WRONG-000', carrier: 'Blue Dart' },
  });
  assert.equal(set.status, 200, JSON.stringify(set.body));
  assert.equal(set.body.order.trackingNumber, 'AWB-WRONG-000');

  const cleared = await api('PATCH', `/orders/${order.body.order.id}/status`, {
    token: parties.sellerToken,
    body: { trackingNumber: '', carrier: null },
  });
  assert.equal(cleared.status, 200, JSON.stringify(cleared.body));
  assert.equal(cleared.body.order.trackingNumber, null, 'an empty value clears the number');
  assert.equal(cleared.body.order.carrier, null);

  // And the real number can be entered after the correction.
  const corrected = await api('PATCH', `/orders/${order.body.order.id}/status`, {
    token: parties.sellerToken,
    body: { trackingNumber: 'AWB123456', carrier: 'Blue Dart' },
  });
  assert.equal(corrected.status, 200, JSON.stringify(corrected.body));
  assert.equal(corrected.body.order.trackingNumber, 'AWB123456');
});

test('the tracking record stays once the order has been delivered', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 500 });
  const order = await placeOrder(parties, 1);
  assert.equal(order.status, 201, JSON.stringify(order.body));

  // The seller cannot dispatch before escrow, so the delivered state is set the way the desk sets
  // it: through the admin order update, which is allowed to override the escrow guard.
  const adminToken = await makeAdmin();

  const delivered = await api('PATCH', `/admin/orders/${order.body.order.id}/status`, {
    token: adminToken,
    body: { status: 'DELIVERED', trackingNumber: 'AWB123456', carrier: 'Blue Dart' },
  });
  assert.equal(delivered.status, 200, JSON.stringify(delivered.body));

  const cleared = await api('PATCH', `/orders/${order.body.order.id}/status`, {
    token: parties.sellerToken,
    body: { trackingNumber: '' },
  });
  assert.equal(cleared.status, 409, JSON.stringify(cleared.body));
  const stored = await prisma.order.findUnique({ where: { id: order.body.order.id } });
  assert.equal(stored.trackingNumber, 'AWB123456');
});

test('the desk cannot store markup in the tracking fields either', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 500 });
  const order = await placeOrder(parties, 1);
  assert.equal(order.status, 201, JSON.stringify(order.body));

  const adminToken = await makeAdmin();

  const rejected = await api('PATCH', `/admin/orders/${order.body.order.id}/status`, {
    token: adminToken,
    body: { trackingNumber: '<script>alert(1)</script>' },
  });
  assert.equal(rejected.status, 400, JSON.stringify(rejected.body));
  const stored = await prisma.order.findUnique({ where: { id: order.body.order.id } });
  assert.equal(stored.trackingNumber, null);
});
