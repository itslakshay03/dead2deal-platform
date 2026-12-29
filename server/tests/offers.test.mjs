import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties } from './helpers.mjs';
import { prisma } from '../src/config/db.js';

test('the offers list carries the buyer, the seller and the product it is about', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api, { quantity: 12, unitPrice: 2500 });

    const rfq = await api('POST', '/rfqs', {
      token: p.buyerToken,
      body: { inventoryItemId: p.itemId, quantity: 4, requestedPrice: 2200, message: 'Need four units this month.' },
    });
    assert.equal(rfq.status, 201, JSON.stringify(rfq.body));
    const rfqId = rfq.body.rfq.id;

    const offer = await api('POST', '/offers', {
      token: p.buyerToken,
      body: { rfqId, amount: 2100, quantity: 4, message: 'Best I can do.' },
    });
    assert.equal(offer.status, 201, JSON.stringify(offer.body));

    const list = await api('GET', '/offers?limit=20', { token: p.sellerToken });
    assert.equal(list.status, 200, JSON.stringify(list.body));

    const row = list.body.offers.find((o) => o.id === offer.body.offer.id);
    assert.ok(row, 'the new offer must appear in the seller list');

    // Everything the offers table renders has to arrive with the row.
    assert.equal(row.sender.id, p.buyerId);
    assert.ok(row.sender.name || row.sender.email, 'sender identity is present');
    assert.ok(row.rfq, 'the RFQ is attached');
    assert.equal(row.rfq.inventoryItem.id, p.itemId);
    assert.ok(row.rfq.inventoryItem.productName, 'product name is present');
    assert.ok(row.rfq.seller.id, 'seller identity is present');
    assert.equal(Number(row.amount), 2100);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});
