import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties } from './helpers.mjs';
import { prisma, disconnectDatabase } from '../src/config/db.js';

/**
 * A seller can accept a buyer's RFQ as it stands, and that becomes an order.
 *
 * Before this, an RFQ could only be answered with an offer, so a seller who was happy with the
 * buyer's terms had no way to say yes and the deal sat at "Submitted" on both sides.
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

const ADDRESS = 'Plot 8, Sector 62, Noida, 201309';

const submitRFQ = async (parties, { quantity = 2, requestedPrice = 450 } = {}) =>
  api('POST', '/rfqs', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity, requestedPrice, message: 'Need these for a project.' },
  });

test('accepting an RFQ creates the order and moves the stock', async () => {
  const parties = await seedParties(api, { quantity: 5, unitPrice: 500 });
  const rfq = await submitRFQ(parties);
  assert.equal(rfq.status, 201, JSON.stringify(rfq.body));

  const accepted = await api('POST', `/rfqs/${rfq.body.rfq.id}/accept`, {
    token: parties.sellerToken,
    body: { shippingAddress: ADDRESS },
  });
  assert.equal(accepted.status, 200, JSON.stringify(accepted.body));
  assert.ok(accepted.body.order?.id, 'an order comes back');
  assert.equal(accepted.body.order.status, 'PROCESSING');
  assert.equal(Number(accepted.body.order.totalAmount), 900, 'two units at the requested 450');

  const rfqAfter = await prisma.rFQ.findUnique({ where: { id: rfq.body.rfq.id } });
  assert.equal(rfqAfter.status, 'ACCEPTED');

  const item = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
  assert.equal(item.quantity, 3, 'two units left the listing');

  const order = await prisma.order.findUnique({ where: { id: accepted.body.order.id } });
  assert.equal(order.buyerId, parties.buyerId);
  assert.equal(order.sellerId, parties.sellerId);
  assert.ok(order.offerId, 'the acceptance is recorded as an accepted offer');
});

test('accepting twice returns the same order instead of creating a second one', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 300 });
  const rfq = await submitRFQ(parties, { quantity: 1, requestedPrice: 300 });

  const first = await api('POST', `/rfqs/${rfq.body.rfq.id}/accept`, {
    token: parties.sellerToken, body: { shippingAddress: ADDRESS },
  });
  const second = await api('POST', `/rfqs/${rfq.body.rfq.id}/accept`, {
    token: parties.sellerToken, body: { shippingAddress: ADDRESS },
  });

  assert.equal(first.status, 200, JSON.stringify(first.body));
  assert.equal(second.status, 200, JSON.stringify(second.body));
  assert.equal(second.body.order.id, first.body.order.id);

  const orders = await prisma.order.count({ where: { inventoryItemId: parties.itemId } });
  assert.equal(orders, 1, 'only one order exists for this RFQ');
});

test('the buyer cannot accept their own request', async () => {
  const parties = await seedParties(api);
  const rfq = await submitRFQ(parties);

  const accepted = await api('POST', `/rfqs/${rfq.body.rfq.id}/accept`, {
    token: parties.buyerToken, body: { shippingAddress: ADDRESS },
  });
  assert.equal(accepted.status, 409, JSON.stringify(accepted.body));
  assert.match(accepted.body.message, /seller/i);
});

test('accepting without a delivery address is refused', async () => {
  const parties = await seedParties(api);
  const rfq = await submitRFQ(parties);

  const accepted = await api('POST', `/rfqs/${rfq.body.rfq.id}/accept`, {
    token: parties.sellerToken, body: { shippingAddress: '' },
  });
  assert.equal(accepted.status, 422, JSON.stringify(accepted.body));
});

test('accepting more units than are in stock fails instead of overselling', async () => {
  const parties = await seedParties(api, { quantity: 1, unitPrice: 700 });
  const rfq = await submitRFQ(parties, { quantity: 5, requestedPrice: 700 });

  const accepted = await api('POST', `/rfqs/${rfq.body.rfq.id}/accept`, {
    token: parties.sellerToken, body: { shippingAddress: ADDRESS },
  });
  assert.equal(accepted.status, 409, JSON.stringify(accepted.body));
  assert.match(accepted.body.message, /stock/i);

  const item = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
  assert.equal(item.quantity, 1, 'stock is untouched');
});

test('a stranger cannot accept somebody else\'s RFQ', async () => {
  const parties = await seedParties(api);
  const other = await seedParties(api);
  const rfq = await submitRFQ(parties);

  const accepted = await api('POST', `/rfqs/${rfq.body.rfq.id}/accept`, {
    token: other.sellerToken, body: { shippingAddress: ADDRESS },
  });
  assert.equal(accepted.status, 403, JSON.stringify(accepted.body));
});
