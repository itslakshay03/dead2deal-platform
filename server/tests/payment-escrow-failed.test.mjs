import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

/**
 * A capture callback is not proof that money moved into escrow.
 *
 * The capture handler used to mark the order's escrow secured whatever state the payment was in.
 * A payment that had already failed therefore left the order reading "held in escrow" with no
 * funds recorded, and the dispatch guard - which reads exactly that flag - let the seller send
 * the goods. This file pins the rule: escrow follows the money that was actually recorded.
 */
process.env.PAYMENT_MODE = 'test';
process.env.PAYMENT_WEBHOOK_SECRET = 'test-webhook-secret';
process.env.PLATFORM_COMMISSION_PERCENT = '5';
process.env.PAYOUT_HOLD_DAYS = '7';

const { startTestServer, makeApi, seedParties } = await import('./helpers.mjs');
const { prisma } = await import('../src/config/db.js');

const SECRET = 'test-webhook-secret';
const sign = (body) => crypto.createHmac('sha256', SECRET).update(body).digest('hex');

function callbackBody(payment, status) {
  return JSON.stringify({
    event: status === 'captured' ? 'payment.captured' : 'payment.failed',
    payload: {
      payment: {
        entity: {
          id: `pay_${crypto.randomBytes(5).toString('hex')}`,
          order_id: payment.providerOrderId,
          amount: Math.round(Number(payment.amount) * 100),
          currency: 'INR',
          status,
        },
      },
    },
  });
}

async function deliverCallback(baseUrl, payment, status) {
  const raw = callbackBody(payment, status);
  const eventId = `evt_${crypto.randomUUID()}`;
  const res = await fetch(`${baseUrl}/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': sign(raw),
      'x-razorpay-event-id': eventId,
    },
    body: raw,
  });
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}

async function orderWithIntent(api, p) {
  const order = await api('POST', '/orders', {
    token: p.buyerToken,
    body: { inventoryItemId: p.itemId, quantity: 2, shippingAddress: 'Plot 4, Noida' },
  });
  assert.equal(order.status, 201, JSON.stringify(order.body));
  const intent = await api('POST', '/payments/intent', {
    token: p.buyerToken,
    body: { orderId: order.body.order.id },
  });
  assert.equal(intent.status, 201, JSON.stringify(intent.body));
  return { order: order.body.order, payment: intent.body.payment };
}

test('a capture for a payment that already failed does not secure the escrow', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api);
    const { order, payment } = await orderWithIntent(api, p);

    const failed = await deliverCallback(baseUrl, payment, 'failed');
    assert.equal(failed.status, 200);
    assert.equal(failed.body.status, 'FAILED');

    // The gateway then reports a capture for the same order. The payment row cannot move out of
    // FAILED, so the capture must change nothing.
    const captured = await deliverCallback(baseUrl, payment, 'captured');
    assert.equal(captured.status, 200);

    const stored = await prisma.payment.findUnique({ where: { id: payment.id } });
    assert.equal(stored.status, 'FAILED', 'a failed payment stays failed');

    const fresh = await prisma.order.findUnique({ where: { id: order.id } });
    assert.equal(fresh.escrowStatus, 'ESCROW_PENDING', 'no money was recorded, so the escrow is not secured');

    // The dispatch guard reads the escrow flag. It must refuse this order.
    const dispatch = await api('PATCH', `/orders/${order.id}/status`, {
      token: p.sellerToken,
      body: { status: 'IN_TRANSIT', carrier: 'Test Courier', trackingNumber: 'TRK-1' },
    });
    assert.equal(dispatch.status, 409, JSON.stringify(dispatch.body));

    // The ignored capture is still recorded, so the desk can see what the gateway sent.
    const ignored = await prisma.paymentEvent.count({ where: { paymentId: payment.id, type: 'CAPTURE_IGNORED' } });
    assert.equal(ignored, 1, 'the capture is recorded even though it moved nothing');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a normal capture still secures the escrow', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api);
    const { order, payment } = await orderWithIntent(api, p);

    const captured = await deliverCallback(baseUrl, payment, 'captured');
    assert.equal(captured.status, 200);
    assert.equal(captured.body.status, 'HELD');

    const fresh = await prisma.order.findUnique({ where: { id: order.id } });
    assert.equal(fresh.escrowStatus, 'ESCROW_SECURED');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});
