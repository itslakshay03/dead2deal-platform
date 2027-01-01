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

test('saving the same dispatch details again writes no second timeline entry', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 500 });
  const order = await placeOrder(parties, 1);
  assert.equal(order.status, 201, JSON.stringify(order.body));
  const orderId = order.body.order.id;
  // Placing the order already writes its "Order placed" row; the correction is counted against it.
  const baseline = await prisma.orderStatusEvent.count({ where: { orderId } });

  const first = await api('PATCH', `/orders/${orderId}/status`, {
    token: parties.sellerToken,
    body: { trackingNumber: 'AWB-SAME-001', carrier: 'Delhivery' },
  });
  assert.equal(first.status, 200, JSON.stringify(first.body));
  const afterFirst = await prisma.orderStatusEvent.count({ where: { orderId } });
  assert.equal(afterFirst, baseline + 1, 'the correction itself is recorded once');

  // The panel is saved without touching either field. Nothing changed, so the history must not
  // claim a correction happened.
  const again = await api('PATCH', `/orders/${orderId}/status`, {
    token: parties.sellerToken,
    body: { trackingNumber: 'AWB-SAME-001', carrier: 'Delhivery' },
  });
  assert.equal(again.status, 200, JSON.stringify(again.body));
  assert.equal(again.body.unchanged, true);
  const afterSecond = await prisma.orderStatusEvent.count({ where: { orderId } });
  assert.equal(afterSecond, afterFirst, 'an unchanged save appends nothing');
});

test('a move with no tracking writes a readable note, not the status code', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 500 });
  const order = await placeOrder(parties, 1);
  assert.equal(order.status, 201, JSON.stringify(order.body));
  const orderId = order.body.order.id;

  // A seller may only dispatch against money in escrow. Funding it through the gateway is another
  // suite's subject, so the order is put in that state directly.
  await prisma.order.update({ where: { id: orderId }, data: { escrowStatus: 'ESCROW_SECURED' } });

  const moved = await api('PATCH', `/orders/${orderId}/status`, {
    token: parties.sellerToken,
    body: { status: 'IN_TRANSIT' },
  });
  assert.equal(moved.status, 200, JSON.stringify(moved.body));

  const events = await prisma.orderStatusEvent.findMany({ where: { orderId }, orderBy: { createdAt: 'asc' } });
  const last = events[events.length - 1];
  assert.equal(last.status, 'IN_TRANSIT');
  assert.equal(last.note, 'Marked in transit');
  assert.ok(!String(last.note).includes('IN_TRANSIT'), 'the note is words, not the enum');
});

test('dispatch details can be added to an order that was delivered with none', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 500 });
  const order = await placeOrder(parties, 1);
  assert.equal(order.status, 201, JSON.stringify(order.body));
  const orderId = order.body.order.id;

  const adminToken = await makeAdmin();
  const delivered = await api('PATCH', `/admin/orders/${orderId}/status`, {
    token: adminToken,
    body: { status: 'DELIVERED' },
  });
  assert.equal(delivered.status, 200, JSON.stringify(delivered.body));
  assert.equal(delivered.body.order.trackingNumber, null, 'delivered with nothing recorded');

  const added = await api('PATCH', `/orders/${orderId}/status`, {
    token: parties.sellerToken,
    body: { trackingNumber: 'API-ADD-001', carrier: 'Delhivery' },
  });
  assert.equal(added.status, 200, JSON.stringify(added.body));
  assert.equal(added.body.order.trackingNumber, 'API-ADD-001');
  assert.equal(added.body.order.carrier, 'Delhivery');
  assert.equal(added.body.order.status, 'DELIVERED', 'the correction does not move the order');
});

test('a completed order still takes a tracking correction', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 500 });
  const order = await placeOrder(parties, 1);
  assert.equal(order.status, 201, JSON.stringify(order.body));
  const orderId = order.body.order.id;

  const adminToken = await makeAdmin();
  const delivered = await api('PATCH', `/admin/orders/${orderId}/status`, {
    token: adminToken,
    body: { status: 'DELIVERED', trackingNumber: 'AWB-OLD-000', carrier: 'Blue Dart' },
  });
  assert.equal(delivered.status, 200, JSON.stringify(delivered.body));

  const completed = await api('PATCH', `/orders/${orderId}/status`, {
    token: parties.buyerToken,
    body: { status: 'COMPLETED' },
  });
  assert.equal(completed.status, 200, JSON.stringify(completed.body));

  const corrected = await api('PATCH', `/orders/${orderId}/status`, {
    token: parties.sellerToken,
    body: { trackingNumber: 'AWB-NEW-001', carrier: 'Delhivery' },
  });
  assert.equal(corrected.status, 200, JSON.stringify(corrected.body));
  assert.equal(corrected.body.order.trackingNumber, 'AWB-NEW-001');
  assert.equal(corrected.body.order.status, 'COMPLETED');
});
