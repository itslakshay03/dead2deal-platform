import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties } from './helpers.mjs';
import { prisma } from '../src/config/db.js';

/**
 * The price a seller edits to is the price a buyer is charged.
 *
 * A listing carries two price columns. Creating a listing writes both, but the seller's edit form
 * only sends `unitPrice`, and the update path wrote only that. The marketplace card and the product
 * page read `unitPrice`, while the order path prices the deal from `listingPrice ?? unitPrice`.
 * After a single price edit the two disagree: the buyer is shown the new price and charged the old
 * one. Raising a price short-changes the seller; lowering it overcharges the buyer.
 *
 * These tests pin the two numbers together from both directions.
 */
const ADDRESS = 'A-1 Test Street, Ghaziabad, Uttar Pradesh 201001';

async function editPrice(api, parties, newPrice) {
  const updated = await api('PUT', `/inventory/${parties.itemId}`, {
    token: parties.sellerToken,
    body: { unitPrice: newPrice },
  });
  assert.equal(updated.status, 200, JSON.stringify(updated.body));
  return updated.body.item;
}

async function placeOrder(api, parties, quantity = 2) {
  return api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity, shippingAddress: ADDRESS },
  });
}

test('raising the price changes both what the buyer sees and what the buyer pays', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const parties = await seedParties(api, { quantity: 10, unitPrice: 1000 });
    await editPrice(api, parties, 1100);

    const product = await api('GET', `/products/${parties.itemId}`);
    assert.equal(product.status, 200, JSON.stringify(product.body));
    const shown = Number((product.body.product || product.body.item).unitPrice);
    assert.equal(shown, 1100, 'the marketplace shows the edited price');

    const order = await placeOrder(api, parties, 2);
    assert.equal(order.status, 201, JSON.stringify(order.body));
    assert.equal(Number(order.body.order.unitPrice), 1100, 'the order is priced at the edited price');
    assert.equal(Number(order.body.order.totalAmount), 2200, 'the total is the edited price x quantity');

    const row = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
    assert.equal(Number(row.listingPrice), 1100, 'the stored listing price follows the edit');
  } finally {
    await close();
  }
});

test('a price drop is what the buyer pays, not the old higher price', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const parties = await seedParties(api, { quantity: 10, unitPrice: 1000 });
    await editPrice(api, parties, 900);

    const order = await placeOrder(api, parties, 2);
    assert.equal(order.status, 201, JSON.stringify(order.body));
    assert.equal(Number(order.body.order.unitPrice), 900, 'a lower price is not charged at the old one');
    assert.equal(Number(order.body.order.totalAmount), 1800, 'the total follows the lower price');
  } finally {
    await close();
  }
});
