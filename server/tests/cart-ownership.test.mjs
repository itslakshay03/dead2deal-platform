import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties } from './helpers.mjs';
import { prisma } from '../src/config/db.js';

/**
 * Removing something from a cart or a wishlist is scoped to the person doing it, and a remove that
 * removed nothing is a 404. It used to answer 200 {"success":true} for another user's row, so the
 * client reported "removed" for an item that stayed exactly where it was.
 */
async function secondBuyer(api, baseUrl) {
  const email = `cart-second-${Date.now()}@example.test`;
  const registered = await api('POST', '/auth/register', {
    body: { email, password: 'BuyerPass123!', name: 'Second Buyer', role: 'BUYER' },
  });
  assert.equal(registered.status, 201, JSON.stringify(registered.body));
  return registered.body.accessToken;
}

test('deleting another buyer\'s cart item answers 404 and leaves it in place', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const parties = await seedParties(api, { quantity: 10, unitPrice: 1000 });
    const otherToken = await secondBuyer(api, baseUrl);

    const added = await api('PUT', '/commerce/cart/items', {
      token: parties.buyerToken,
      body: { inventoryItemId: parties.itemId, quantity: 2 },
    });
    assert.equal(added.status, 200, JSON.stringify(added.body));

    const intruder = await api('DELETE', `/commerce/cart/items/${parties.itemId}`, { token: otherToken });
    assert.equal(intruder.status, 404, JSON.stringify(intruder.body));
    assert.equal(intruder.body.success, false);

    const stillThere = await api('GET', '/commerce/cart', { token: parties.buyerToken });
    assert.equal(stillThere.status, 200);
    assert.equal(stillThere.body.items.length, 1, 'the owner still has their item');

    // The owner's own remove works, and a second remove is the same 404 as any missing item.
    const own = await api('DELETE', `/commerce/cart/items/${parties.itemId}`, { token: parties.buyerToken });
    assert.equal(own.status, 200, JSON.stringify(own.body));
    const again = await api('DELETE', `/commerce/cart/items/${parties.itemId}`, { token: parties.buyerToken });
    assert.equal(again.status, 404, JSON.stringify(again.body));
    const empty = await api('GET', '/commerce/cart', { token: parties.buyerToken });
    assert.equal(empty.body.items.length, 0);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('deleting another buyer\'s wishlist item answers 404 and leaves it in place', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const parties = await seedParties(api, { quantity: 10, unitPrice: 1000 });
    const otherToken = await secondBuyer(api, baseUrl);

    const added = await api('PUT', '/commerce/wishlist/items', {
      token: parties.buyerToken,
      body: { inventoryItemId: parties.itemId },
    });
    assert.equal(added.status, 200, JSON.stringify(added.body));

    const intruder = await api('DELETE', `/commerce/wishlist/items/${parties.itemId}`, { token: otherToken });
    assert.equal(intruder.status, 404, JSON.stringify(intruder.body));

    const stillThere = await api('GET', '/commerce/wishlist', { token: parties.buyerToken });
    assert.equal(stillThere.body.items.length, 1, 'the owner still has their item');

    const own = await api('DELETE', `/commerce/wishlist/items/${parties.itemId}`, { token: parties.buyerToken });
    assert.equal(own.status, 200, JSON.stringify(own.body));
  } finally {
    await close();
    await prisma.$disconnect();
  }
});
