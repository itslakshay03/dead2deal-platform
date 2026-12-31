import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, uniqueEmail, seedParties } from './helpers.mjs';
import { prisma, disconnectDatabase } from '../src/config/db.js';

/**
 * The three findings from the security audit, written as tests so they stay fixed.
 *
 * Each one failed before the fix: a password hash in an order payload, a buyer able to simulate
 * their own payment, and a notification belonging to someone else being editable by id.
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

test('no endpoint hands back a password hash', async () => {
  const { sellerToken, buyerToken, itemId } = await seedParties(api);

  const order = await api('POST', '/orders', {
    token: buyerToken,
    body: { inventoryItemId: itemId, quantity: 1, shippingAddress: '12 Test Street, Ghaziabad, 201001' },
  });
  assert.equal(order.status, 201, JSON.stringify(order.body));

  const detail = await api('GET', `/orders/${order.body.order.id}`, { token: buyerToken });
  assert.equal(detail.status, 200);
  const payload = JSON.stringify(detail.body);
  assert.equal(/passwordHash/.test(payload), false, 'the order payload must not carry a password hash');

  // The seller reads the same order and must not see it either.
  const asSeller = await api('GET', `/orders/${order.body.order.id}`, { token: sellerToken });
  assert.equal(/passwordHash/.test(JSON.stringify(asSeller.body)), false);

  // Nor does a listing, which embeds its seller.
  const listing = await api('GET', `/inventory/${itemId}`);
  assert.equal(/passwordHash/.test(JSON.stringify(listing.body)), false);
});

test('only the buyer on the order (or an admin) can settle a test-mode payment', async () => {
  const { buyerToken, itemId } = await seedParties(api);

  const order = await api('POST', '/orders', {
    token: buyerToken,
    body: { inventoryItemId: itemId, quantity: 1, shippingAddress: '12 Test Street, Ghaziabad, 201001' },
  });
  assert.equal(order.status, 201, JSON.stringify(order.body));

  const intent = await api('POST', '/payments/intent', { token: buyerToken, body: { orderId: order.body.order.id } });
  const paymentId = intent.body?.payment?.id;
  assert.ok(paymentId, `payment intent failed: ${intent.status} ${JSON.stringify(intent.body)}`);

  // Another buyer has no business settling somebody else's order, test mode or not.
  const other = await seedParties(api);
  const asStranger = await api('POST', `/payments/${paymentId}/simulate`, { token: other.buyerToken, body: { outcome: 'captured' } });
  assert.equal(asStranger.status, 403, 'a stranger must not settle another buyer\'s payment');
  assert.match(String(asStranger.body?.message || ''), /buyer/i);

  // The buyer who owns the order can finish the test-mode checkout: without that there is no way
  // to demonstrate the payment, escrow and payout path at all.
  const asBuyer = await api('POST', `/payments/${paymentId}/simulate`, { token: buyerToken, body: { outcome: 'captured' } });
  assert.equal(asBuyer.status, 200, JSON.stringify(asBuyer.body));

  const adminEmail = uniqueEmail('auditadmin');
  const adminRegister = await api('POST', '/auth/register', {
    body: { email: adminEmail, password: 'AdminPass123!', name: 'Audit Admin', role: 'BUYER' },
  });
  await prisma.user.update({ where: { id: adminRegister.body.user.id }, data: { role: 'ADMIN' } });
  const adminLogin = await api('POST', '/auth/login', {
    body: { email: adminEmail, password: 'AdminPass123!', portal: 'admin' },
  });
  const adminToken = adminLogin.body?.accessToken;
  assert.ok(adminToken, `admin sign-in failed: ${adminLogin.status} ${JSON.stringify(adminLogin.body)}`);

  const asAdmin = await api('POST', `/payments/${paymentId}/simulate`, { token: adminToken, body: { outcome: 'captured' } });
  assert.ok([200, 404].includes(asAdmin.status), `admin simulate answered ${asAdmin.status}: ${JSON.stringify(asAdmin.body)}`);
});

test('a notification belonging to someone else cannot be marked read', async () => {
  const { sellerToken, buyerToken, itemId } = await seedParties(api);

  const order = await api('POST', '/orders', {
    token: buyerToken,
    body: { inventoryItemId: itemId, quantity: 1, shippingAddress: '12 Test Street, Ghaziabad, 201001' },
  });
  assert.equal(order.status, 201, JSON.stringify(order.body));

  // Placing the order notifies the seller.
  const sellerFeed = await api('GET', '/notifications', { token: sellerToken });
  const notification = (sellerFeed.body?.notifications || [])[0];
  assert.ok(notification?.id, 'the seller should have been notified about the order');

  // A different account tries to touch it by id.
  const otherEmail = uniqueEmail('nosy');
  const other = await api('POST', '/auth/register', {
    body: { email: otherEmail, password: 'OtherPass123!', name: 'Other Buyer', role: 'BUYER' },
  });

  const read = await api('PATCH', `/notifications/${notification.id}/read`, { token: other.body.accessToken });
  assert.equal(read.status, 404, 'another account must not be able to mark this notification read');

  const unread = await api('PATCH', `/notifications/${notification.id}/unread`, { token: other.body.accessToken });
  assert.equal(unread.status, 404);

  // The owner still can.
  const ownerRead = await api('PATCH', `/notifications/${notification.id}/read`, { token: sellerToken });
  assert.equal(ownerRead.status, 200);
});
