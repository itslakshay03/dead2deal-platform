import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties } from './helpers.mjs';
import { prisma } from '../src/config/db.js';

/**
 * A listing that is not on the market cannot be bought through the negotiation path.
 *
 * The direct order path has always refused a listing whose status is not ACTIVE. RFQ -> offer ->
 * accept did not, so a draft listing could be ordered by raising a request against it and
 * accepting the answer. These tests pin the guard on all three doors and prove the ordinary
 * negotiation on a live listing still works.
 */
const UNAVAILABLE = 'This listing is no longer available for ordering.';

async function draftListing(api, sellerToken, overrides = {}) {
  const created = await api('POST', '/inventory', {
    token: sellerToken,
    body: {
      title: 'Draft only centrifugal pump',
      category: 'Industrial Machinery',
      quantity: 10,
      unitPrice: 1000,
      condition: 'USED',
      status: 'DRAFT',
      ...overrides,
    },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  return created.body.item;
}

test('an RFQ cannot be raised against a listing that is not on the market', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const parties = await seedParties(api, { quantity: 10, unitPrice: 1000 });
    const draft = await draftListing(api, parties.sellerToken);

    const rfq = await api('POST', '/rfqs', {
      token: parties.buyerToken,
      body: { inventoryItemId: draft.id, quantity: 1 },
    });
    assert.equal(rfq.status, 409, JSON.stringify(rfq.body));
    assert.equal(rfq.body.message, UNAVAILABLE);

    const rows = await prisma.rFQ.count({ where: { inventoryItemId: draft.id } });
    assert.equal(rows, 0, 'no RFQ row is written against a draft listing');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('an offer cannot be accepted once its listing has left the market', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const parties = await seedParties(api, { quantity: 10, unitPrice: 1000 });

    const rfq = await api('POST', '/rfqs', {
      token: parties.buyerToken,
      body: { inventoryItemId: parties.itemId, quantity: 2, requestedPrice: 900 },
    });
    assert.equal(rfq.status, 201, JSON.stringify(rfq.body));

    const offer = await api('POST', '/offers', {
      token: parties.sellerToken,
      body: { rfqId: rfq.body.rfq.id, amount: 950, quantity: 2 },
    });
    assert.equal(offer.status, 201, JSON.stringify(offer.body));

    // The seller takes the listing off the market before the buyer accepts.
    const drafted = await api('PATCH', `/inventory/${parties.itemId}/status`, {
      token: parties.sellerToken,
      body: { status: 'DRAFT' },
    });
    assert.equal(drafted.status, 200, JSON.stringify(drafted.body));

    const accepted = await api('POST', `/offers/${offer.body.offer.id}/accept`, {
      token: parties.buyerToken,
      body: { shippingAddress: '12 Market Road, Noida, Uttar Pradesh' },
    });
    assert.equal(accepted.status, 409, JSON.stringify(accepted.body));
    assert.equal(accepted.body.message, UNAVAILABLE);

    assert.equal(await prisma.order.count({ where: { offerId: offer.body.offer.id } }), 0, 'no order is created');
    const listing = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
    assert.equal(listing.quantity, 10, 'stock is untouched');
    const stored = await prisma.offer.findUnique({ where: { id: offer.body.offer.id } });
    assert.notEqual(stored.status, 'ACCEPTED', 'the offer is not marked accepted');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('an RFQ cannot be accepted once its listing has left the market', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const parties = await seedParties(api, { quantity: 10, unitPrice: 1000 });

    const rfq = await api('POST', '/rfqs', {
      token: parties.buyerToken,
      body: { inventoryItemId: parties.itemId, quantity: 3, requestedPrice: 1000 },
    });
    assert.equal(rfq.status, 201, JSON.stringify(rfq.body));

    await api('PATCH', `/inventory/${parties.itemId}/status`, {
      token: parties.sellerToken,
      body: { status: 'DRAFT' },
    });

    const accepted = await api('POST', `/rfqs/${rfq.body.rfq.id}/accept`, {
      token: parties.sellerToken,
      body: { shippingAddress: '12 Market Road, Noida, Uttar Pradesh' },
    });
    assert.equal(accepted.status, 409, JSON.stringify(accepted.body));
    assert.equal(accepted.body.message, UNAVAILABLE);
    assert.equal(await prisma.order.count({ where: { inventoryItemId: parties.itemId } }), 0, 'no order is created');
    const listing = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
    assert.equal(listing.quantity, 10, 'stock is untouched');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('the ordinary negotiation on a live listing still creates its order', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const parties = await seedParties(api, { quantity: 10, unitPrice: 1000 });

    const rfq = await api('POST', '/rfqs', {
      token: parties.buyerToken,
      body: { inventoryItemId: parties.itemId, quantity: 4, requestedPrice: 900 },
    });
    assert.equal(rfq.status, 201, JSON.stringify(rfq.body));

    const offer = await api('POST', '/offers', {
      token: parties.sellerToken,
      body: { rfqId: rfq.body.rfq.id, amount: 950, quantity: 4 },
    });
    assert.equal(offer.status, 201, JSON.stringify(offer.body));

    const accepted = await api('POST', `/offers/${offer.body.offer.id}/accept`, {
      token: parties.buyerToken,
      body: { shippingAddress: '12 Market Road, Noida, Uttar Pradesh' },
    });
    assert.equal(accepted.status, 200, JSON.stringify(accepted.body));
    assert.equal(accepted.body.order.status, 'PROCESSING');
    assert.equal(Number(accepted.body.order.quantity), 4);

    const listing = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
    assert.equal(listing.quantity, 6, 'the accepted quantity is reserved');

    // A repeat accept is still the same order, not a second one and not a 409.
    const again = await api('POST', `/offers/${offer.body.offer.id}/accept`, {
      token: parties.buyerToken,
      body: { shippingAddress: '12 Market Road, Noida, Uttar Pradesh' },
    });
    assert.equal(again.status, 200, JSON.stringify(again.body));
    assert.equal(again.body.order.id, accepted.body.order.id);
    assert.equal(await prisma.order.count({ where: { offerId: offer.body.offer.id } }), 1);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a listing sold out by the accepted offer can still answer a repeat accept', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const parties = await seedParties(api, { quantity: 2, unitPrice: 1000 });

    const rfq = await api('POST', '/rfqs', {
      token: parties.buyerToken,
      body: { inventoryItemId: parties.itemId, quantity: 2, requestedPrice: 900 },
    });
    assert.equal(rfq.status, 201, JSON.stringify(rfq.body));

    const offer = await api('POST', '/offers', {
      token: parties.sellerToken,
      body: { rfqId: rfq.body.rfq.id, amount: 900, quantity: 2 },
    });
    assert.equal(offer.status, 201, JSON.stringify(offer.body));

    const accepted = await api('POST', `/offers/${offer.body.offer.id}/accept`, {
      token: parties.buyerToken,
      body: { shippingAddress: '12 Market Road, Noida, Uttar Pradesh' },
    });
    assert.equal(accepted.status, 200, JSON.stringify(accepted.body));

    // The whole lot went, so the listing is SOLD. The idempotent repeat must not turn that into
    // "no longer available" for the buyer who already owns the order.
    const sold = await prisma.inventoryItem.findUnique({ where: { id: parties.itemId } });
    assert.equal(sold.status, 'SOLD');

    const again = await api('POST', `/offers/${offer.body.offer.id}/accept`, {
      token: parties.buyerToken,
      body: { shippingAddress: '12 Market Road, Noida, Uttar Pradesh' },
    });
    assert.equal(again.status, 200, JSON.stringify(again.body));
    assert.equal(again.body.order.id, accepted.body.order.id);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});
