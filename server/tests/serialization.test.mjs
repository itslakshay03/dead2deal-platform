import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties } from './helpers.mjs';
import { disconnectDatabase } from '../src/config/db.js';

/**
 * Money and time must survive the response filter as the shapes a client can use.
 *
 * The filter that keeps password hashes out of responses once rebuilt every object through
 * Object.entries. A Prisma Decimal has no plain own fields, so a total serialised as {d,e,s} and
 * Number(total) became NaN - every price in the app. A Date would have become {}. These asserts
 * read the JSON a client actually receives, so a filter that mangles either one fails here.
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

const isMoney = (value) => typeof value === 'number' && Number.isFinite(value);

test('order money fields arrive as numbers, and timestamps as ISO strings', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 1250 });

  const created = await api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity: 2, shippingAddress: 'Plot 5, Sector 62, Noida, 201309' },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));

  const order = created.body.order;
  assert.ok(isMoney(order.totalAmount), `totalAmount must be a number, got ${JSON.stringify(order.totalAmount)}`);
  assert.equal(order.totalAmount, 2500);
  assert.ok(isMoney(order.unitPrice), `unitPrice must be a number, got ${JSON.stringify(order.unitPrice)}`);
  assert.equal(order.unitPrice, 1250);
  if (order.subtotal !== null && order.subtotal !== undefined) {
    assert.ok(isMoney(order.subtotal), 'subtotal must be a number or null');
  }
  assert.equal(typeof order.createdAt, 'string');
  assert.match(order.createdAt, /^\d{4}-\d{2}-\d{2}T/, 'createdAt must be an ISO string, not an object');

  const read = await api('GET', `/orders/${order.id}`, { token: parties.buyerToken });
  assert.equal(read.status, 200);
  assert.ok(isMoney(read.body.order.totalAmount), 'the read path must round-trip money as a number too');
  assert.equal(typeof read.body.order.createdAt, 'string');
});

test('offer and payment amounts arrive as numbers', async () => {
  const parties = await seedParties(api, { quantity: 5, unitPrice: 1000 });

  const rfq = await api('POST', '/rfqs', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity: 3, requestedPrice: 900 },
  });
  assert.equal(rfq.status, 201, JSON.stringify(rfq.body));

  const offer = await api('POST', '/offers', {
    token: parties.sellerToken,
    body: { rfqId: rfq.body.rfq.id, amount: 950, quantity: 3 },
  });
  assert.equal(offer.status, 201, JSON.stringify(offer.body));
  assert.ok(isMoney(offer.body.offer.amount), `offer.amount must be a number, got ${JSON.stringify(offer.body.offer.amount)}`);

  const accepted = await api('POST', `/offers/${offer.body.offer.id}/accept`, {
    token: parties.buyerToken,
    body: { shippingAddress: 'Plot 5, Sector 62, Noida, 201309' },
  });
  assert.equal(accepted.status, 200, JSON.stringify(accepted.body));
  assert.ok(isMoney(accepted.body.order.totalAmount), 'the accepted offer order total must be a number');
  assert.equal(accepted.body.order.totalAmount, 2850);

  const intent = await api('POST', '/payments/intent', {
    token: parties.buyerToken,
    body: { orderId: accepted.body.order.id },
  });
  assert.ok([200, 201].includes(intent.status), JSON.stringify(intent.body));
  assert.ok(isMoney(intent.body.payment.amount), `payment.amount must be a number, got ${JSON.stringify(intent.body.payment.amount)}`);
  assert.equal(intent.body.payment.amount, 2850);
  assert.equal(typeof intent.body.payment.createdAt, 'string');
});
