import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

/**
 * One key, one order - even when both requests are in flight at the same time.
 *
 * The middleware used to look the key up and write it after the handler had already run, so two
 * requests that arrived together both found no row and both placed an order. A double tap on
 * "place order" is exactly that shape. The key is now claimed before the handler runs.
 */
process.env.PAYMENT_MODE = 'test';
process.env.PAYMENT_WEBHOOK_SECRET = 'test-webhook-secret';
process.env.PLATFORM_COMMISSION_PERCENT = '5';
process.env.PAYOUT_HOLD_DAYS = '7';

const { startTestServer, makeApi, seedParties } = await import('./helpers.mjs');
const { prisma } = await import('../src/config/db.js');

test('two simultaneous orders with the same key leave one order', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api, { quantity: 20 });
    const key = `race-${crypto.randomUUID()}`;
    const body = JSON.stringify({
      inventoryItemId: p.itemId,
      quantity: 5,
      shippingAddress: 'Plot 4, Noida',
    });

    const place = () => fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${p.buyerToken}`,
        'Idempotency-Key': key,
      },
      body,
    }).then(async (res) => ({ status: res.status, body: await res.json().catch(() => null) }));

    const [a, b] = await Promise.all([place(), place()]);
    const statuses = [a.status, b.status].sort();
    assert.ok(
      statuses[0] === 201 || statuses[0] === 200,
      `at least one request is answered with an order, got ${JSON.stringify(statuses)}`
    );
    assert.ok(
      [200, 201, 409].includes(statuses[1]),
      `the duplicate is either a replay or an in-progress refusal, got ${JSON.stringify(statuses)}`
    );

    const orders = await prisma.order.findMany({ where: { buyerId: p.buyerId, inventoryItemId: p.itemId } });
    assert.equal(orders.length, 1, 'one key places one order');

    // A replay answers with the same order, so a client cannot be told it placed two.
    const ids = [a, b].map((r) => r.body?.order?.id).filter(Boolean);
    assert.equal(new Set(ids).size, 1, 'both answers name the same order');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a retry after the first request finished replays the stored answer', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api, { quantity: 20 });
    const key = `retry-${crypto.randomUUID()}`;
    const body = JSON.stringify({ inventoryItemId: p.itemId, quantity: 5, shippingAddress: 'Plot 4, Noida' });
    const place = () => fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${p.buyerToken}`,
        'Idempotency-Key': key,
      },
      body,
    }).then(async (res) => ({ status: res.status, body: await res.json().catch(() => null), replay: res.headers.get('idempotent-replay') }));

    const first = await place();
    assert.equal(first.status, 201, JSON.stringify(first.body));
    const second = await place();
    assert.equal(second.status, 201);
    assert.equal(second.replay, 'true');
    assert.equal(second.body.order.id, first.body.order.id);

    const orders = await prisma.order.findMany({ where: { buyerId: p.buyerId, inventoryItemId: p.itemId } });
    assert.equal(orders.length, 1);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});
