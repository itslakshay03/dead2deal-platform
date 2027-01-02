import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties } from './helpers.mjs';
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

test('the order total is computed by the server, not taken from the request body', async () => {
  const parties = await seedParties(api, { quantity: 5, unitPrice: 1000 });

  // The forged value: 3 units of a ₹1,000 item, with totalAmount: 1 in the body.
  const order = await api('POST', '/orders', {
    token: parties.buyerToken,
    body: {
      inventoryItemId: parties.itemId,
      quantity: 3,
      totalAmount: 1,
      shippingAddress: 'Plot 12, MIDC, Pune',
    },
  });

  assert.equal(order.status, 201, JSON.stringify(order.body));
  assert.equal(Number(order.body.order.totalAmount), 3000, 'total must be unitPrice x quantity');
  assert.equal(Number(order.body.order.quantity), 3);

  const stored = await prisma.order.findUnique({ where: { id: order.body.order.id } });
  assert.equal(Number(stored.totalAmount), 3000);
});

test('a new order starts as ESCROW_PENDING, because no money has moved yet', async () => {
  const parties = await seedParties(api, { quantity: 4, unitPrice: 500 });

  const order = await api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity: 2, shippingAddress: 'Plot 4, Noida, 201301' },
  });

  assert.equal(order.status, 201, JSON.stringify(order.body));
  assert.equal(order.body.order.escrowStatus, 'ESCROW_PENDING');
});

test('an order larger than available stock is rejected and leaves stock untouched', async () => {
  const parties = await seedParties(api, { quantity: 5, unitPrice: 1000 });

  const order = await api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity: 100000, totalAmount: 1, shippingAddress: 'Plot 4, Noida, 201301' },
  });

  assert.equal(order.status, 409, JSON.stringify(order.body));
  assert.match(order.body.message, /available/i);

  const item = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
  assert.equal(item.quantity, 5, 'stock must not change when the order fails');

  const orderCount = await prisma.order.count({ where: { inventoryItemId: parties.itemId } });
  assert.equal(orderCount, 0, 'no order row may be written when the order fails');
});

test('concurrent orders cannot oversell the last units', async () => {
  const parties = await seedParties(api, { quantity: 5, unitPrice: 1000 });

  const attempts = await Promise.all(
    Array.from({ length: 8 }, () =>
      api('POST', '/orders', {
        token: parties.buyerToken,
        body: { inventoryItemId: parties.itemId, quantity: 1, shippingAddress: 'Plot 4, Noida, 201301' },
      })
    )
  );

  const created = attempts.filter((r) => r.status === 201);
  const rejected = attempts.filter((r) => r.status === 409);

  assert.equal(created.length, 5, `expected exactly 5 orders to succeed, got ${created.length}`);
  assert.equal(rejected.length, 3, `expected 3 rejections, got ${rejected.length}`);

  const item = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
  assert.equal(item.quantity, 0, 'stock must land on zero, never negative');
  assert.equal(item.status, 'SOLD');

  const total = created.reduce((sum, r) => sum + Number(r.body.order.totalAmount), 0);
  assert.equal(total, 5000);
});

test('accepting an offer creates the order with a server-side total and reserves stock', async () => {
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

  const accepted = await api('POST', `/offers/${offer.body.offer.id}/accept`, {
    token: parties.buyerToken,
    body: { shippingAddress: 'Plot 4, Noida, 201301' },
  });
  assert.equal(accepted.status, 200, JSON.stringify(accepted.body));

  assert.equal(Number(accepted.body.order.totalAmount), 2850, '950 x 3');
  assert.equal(accepted.body.order.escrowStatus, 'ESCROW_PENDING');

  const item = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
  assert.equal(item.quantity, 2);
});

test('accepting an offer for more stock than exists is rejected and creates no order', async () => {
  // A quote above stock is now refused when it is written, so the case that still reaches the
  // acceptance path is stock that fell after the quote. That is the case this test pins: the quote
  // stands, the stock shrinks, and accepting it fails without creating an order or moving stock.
  const parties = await seedParties(api, { quantity: 5, unitPrice: 1000 });

  const rfq = await api('POST', '/rfqs', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity: 5, requestedPrice: 900 },
  });
  const offer = await api('POST', '/offers', {
    token: parties.sellerToken,
    body: { rfqId: rfq.body.rfq.id, amount: 950, quantity: 5 },
  });
  assert.equal(offer.status, 201, JSON.stringify(offer.body));

  const direct = await api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity: 3, shippingAddress: 'Plot 4, Noida, 201301' },
  });
  assert.equal(direct.status, 201, JSON.stringify(direct.body));

  const accepted = await api('POST', `/offers/${offer.body.offer.id}/accept`, {
    token: parties.buyerToken,
    body: { shippingAddress: 'Plot 4, Noida, 201301' },
  });

  assert.equal(accepted.status, 409, JSON.stringify(accepted.body));
  assert.match(accepted.body.message, /only 2 units/i);

  const item = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
  assert.equal(item.quantity, 2, 'stock must not move when acceptance fails');

  const offerOrders = await prisma.order.count({ where: { offerId: offer.body.offer.id } });
  assert.equal(offerOrders, 0, 'a refused acceptance creates no order');
});

test('the two GST halves add up to the GST on the goods, to the paisa', async () => {
  // 3 x 250.50 at 18% gives 135.27 of GST. Rounding each half separately printed 67.64 + 67.64,
  // which is a paisa more than the tax the order was priced with.
  const { priceBreakdownFor } = await import('../src/utils/orderPricing.js');
  const intra = priceBreakdownFor({
    unitPrice: 250.5,
    quantity: 3,
    goodsGstRatePercent: 18,
    buyerState: 'Uttar Pradesh',
    sellerState: 'Uttar Pradesh',
  });
  assert.equal(intra.goodsGstAmount, 135.27);
  assert.equal(Math.round((intra.cgstAmount + intra.sgstAmount) * 100) / 100, intra.goodsGstAmount);
  assert.equal(Math.round((intra.subtotal + intra.goodsGstAmount) * 100) / 100, intra.totalAmount);

  const inter = priceBreakdownFor({
    unitPrice: 250.5,
    quantity: 3,
    goodsGstRatePercent: 18,
    buyerState: 'Karnataka',
    sellerState: 'Uttar Pradesh',
  });
  assert.equal(inter.igstAmount, inter.goodsGstAmount);
  assert.equal(inter.cgstAmount, null);
});
