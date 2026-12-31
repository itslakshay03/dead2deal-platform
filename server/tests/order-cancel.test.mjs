import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties } from './helpers.mjs';
import { prisma, disconnectDatabase } from '../src/config/db.js';

/**
 * A buyer can call an order off before anything has moved, and the stock comes back.
 *
 * Once the seller has dispatched it, or money has been captured, cancelling is a dispute instead.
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

const placeOrder = async (parties, quantity = 1) =>
  api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity, shippingAddress: 'Plot 8, Sector 62, Noida, 201309' },
  });

test('cancelling before dispatch puts the stock back', async () => {
  const parties = await seedParties(api, { quantity: 5, unitPrice: 400 });
  const order = await placeOrder(parties, 2);
  assert.equal(order.status, 201, JSON.stringify(order.body));

  const before = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
  assert.equal(before.quantity, 3);

  const cancelled = await api('POST', `/orders/${order.body.order.id}/cancel`, {
    token: parties.buyerToken,
    body: { reason: 'No longer needed' },
  });
  assert.equal(cancelled.status, 200, JSON.stringify(cancelled.body));
  assert.equal(cancelled.body.order.status, 'CANCELLED');

  const after = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
  assert.equal(after.quantity, 5, 'the two units are back on the listing');

  const events = await prisma.orderStatusEvent.findMany({ where: { orderId: order.body.order.id } });
  assert.ok(events.some((e) => e.status === 'CANCELLED'), 'the timeline records the cancellation');

  const again = await api('POST', `/orders/${order.body.order.id}/cancel`, { token: parties.buyerToken, body: {} });
  assert.equal(again.status, 200);
  assert.equal(again.body.alreadyCancelled, true);
  assert.equal((await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } })).quantity, 5, 'stock is not restored twice');
});

test('the seller cannot cancel, and a dispatched order cannot be cancelled', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 300 });
  const order = await placeOrder(parties, 1);
  assert.equal(order.status, 201, JSON.stringify(order.body));

  const asSeller = await api('POST', `/orders/${order.body.order.id}/cancel`, { token: parties.sellerToken, body: {} });
  assert.equal(asSeller.status, 403);

  await api('PATCH', `/orders/${order.body.order.id}/status`, {
    token: parties.sellerToken,
    body: { trackingNumber: 'AWB123456', carrier: 'Blue Dart' },
  });

  const dispatched = await api('POST', `/orders/${order.body.order.id}/cancel`, { token: parties.buyerToken, body: {} });
  assert.equal(dispatched.status, 409);
  assert.match(String(dispatched.body.message), /dispatched/i);
});
