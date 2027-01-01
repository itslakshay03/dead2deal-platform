import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

/**
 * A buyer whose first payment attempt failed must be able to pay again.
 *
 * The intent endpoint returned the failed payment row and the capture path cannot move FAILED to
 * PAID, so the order was stuck: the only way out was to cancel and order the goods again. This
 * pins the retry: a new gateway order on the same payment row, back to PENDING, and a capture on
 * the new gateway order holds the funds.
 */
process.env.PAYMENT_MODE = 'test';
process.env.PAYMENT_WEBHOOK_SECRET = 'test-webhook-secret';
process.env.PLATFORM_COMMISSION_PERCENT = '5';
process.env.PAYOUT_HOLD_DAYS = '7';

const { startTestServer, makeApi, seedParties } = await import('./helpers.mjs');
const { prisma } = await import('../src/config/db.js');

const SECRET = 'test-webhook-secret';
const sign = (body) => crypto.createHmac('sha256', SECRET).update(body).digest('hex');

async function deliverCallback(baseUrl, providerOrderId, amount, status) {
  const raw = JSON.stringify({
    event: status === 'captured' ? 'payment.captured' : 'payment.failed',
    payload: {
      payment: {
        entity: {
          id: `pay_${crypto.randomBytes(5).toString('hex')}`,
          order_id: providerOrderId,
          amount: Math.round(Number(amount) * 100),
          currency: 'INR',
          status,
        },
      },
    },
  });
  const res = await fetch(`${baseUrl}/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': sign(raw),
      'x-razorpay-event-id': `evt_${crypto.randomUUID()}`,
    },
    body: raw,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

test('a failed payment can be started again and then captured', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api);
    const order = await api('POST', '/orders', {
      token: p.buyerToken,
      body: { inventoryItemId: p.itemId, quantity: 2, shippingAddress: 'Plot 4, Noida' },
    });
    assert.equal(order.status, 201, JSON.stringify(order.body));
    const orderId = order.body.order.id;

    const first = await api('POST', '/payments/intent', { token: p.buyerToken, body: { orderId } });
    assert.equal(first.status, 201, JSON.stringify(first.body));
    const firstPayment = first.body.payment;

    const failed = await deliverCallback(baseUrl, firstPayment.providerOrderId, firstPayment.amount, 'failed');
    assert.equal(failed.body.status, 'FAILED');

    // The buyer tries again. This has to open a fresh gateway order instead of handing back the
    // failed row.
    const second = await api('POST', '/payments/intent', { token: p.buyerToken, body: { orderId } });
    assert.equal(second.status, 201, JSON.stringify(second.body));
    assert.equal(second.body.reused, false, 'a retry is a new intent, not a reuse of the failed one');
    assert.equal(second.body.payment.id, firstPayment.id, 'one order keeps one payment row');
    assert.equal(second.body.payment.status, 'PENDING');
    assert.notEqual(
      second.body.payment.providerOrderId,
      firstPayment.providerOrderId,
      'the retry gets its own gateway order'
    );

    const captured = await deliverCallback(
      baseUrl,
      second.body.payment.providerOrderId,
      second.body.payment.amount,
      'captured'
    );
    assert.equal(captured.status, 200, JSON.stringify(captured.body));
    assert.equal(captured.body.status, 'HELD', 'the retry can actually be paid');

    const fresh = await prisma.order.findUnique({ where: { id: orderId } });
    assert.equal(fresh.escrowStatus, 'ESCROW_SECURED');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a second intent on a live payment is still a reuse', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api);
    const order = await api('POST', '/orders', {
      token: p.buyerToken,
      body: { inventoryItemId: p.itemId, quantity: 2, shippingAddress: 'Plot 4, Noida' },
    });
    const orderId = order.body.order.id;

    const first = await api('POST', '/payments/intent', { token: p.buyerToken, body: { orderId } });
    assert.equal(first.status, 201);
    const again = await api('POST', '/payments/intent', { token: p.buyerToken, body: { orderId } });
    assert.equal(again.status, 200);
    assert.equal(again.body.reused, true);
    assert.equal(again.body.payment.providerOrderId, first.body.payment.providerOrderId);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});
