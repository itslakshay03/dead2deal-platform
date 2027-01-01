import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

/**
 * Phase 4: money. Every test here runs against real Postgres and the real HTTP server,
 * with the gateway in test mode. What is being proven is not that the happy path works -
 * it is that nothing else does.
 */
process.env.PAYMENT_MODE = 'test';
process.env.PAYMENT_WEBHOOK_SECRET = 'test-webhook-secret';
process.env.PLATFORM_COMMISSION_PERCENT = '5';
process.env.PAYOUT_HOLD_DAYS = '7';

const bcrypt = (await import('bcryptjs')).default ?? (await import('bcryptjs'));
const { startTestServer, makeApi, seedParties, uniqueEmail } = await import('./helpers.mjs');
const { prisma } = await import('../src/config/db.js');
const { handleWebhook, releasePayment, reconcilePayments, computePayout } =
  await import('../src/services/payments/paymentService.js');
const { gateway } = await import('../src/services/payments/gateway.js');

const SECRET = 'test-webhook-secret';
const sign = (body) => crypto.createHmac('sha256', SECRET).update(body).digest('hex');

async function makeOrder(api, p, quantity = 2) {
  const order = await api('POST', '/orders', {
    token: p.buyerToken,
    body: { inventoryItemId: p.itemId, quantity, shippingAddress: 'Plot 4, Noida' },
  });
  assert.equal(order.status, 201, JSON.stringify(order.body));
  return order.body.order;
}

async function makePayment(api, p, quantity = 2) {
  const order = await makeOrder(api, p, quantity);
  const intent = await api('POST', '/payments/intent', { token: p.buyerToken, body: { orderId: order.id } });
  assert.equal(intent.status, 201, JSON.stringify(intent.body));
  return { order, payment: intent.body.payment };
}

function capturedBody(payment, { amount, eventId = `evt_${crypto.randomUUID()}`, status = 'captured' } = {}) {
  return {
    eventId,
    raw: JSON.stringify({
      event: status === 'captured' ? 'payment.captured' : 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: `pay_${crypto.randomBytes(5).toString('hex')}`,
            order_id: payment.providerOrderId,
            amount: amount ?? Math.round(Number(payment.amount) * 100),
            currency: 'INR',
            status,
          },
        },
      },
    }),
  };
}

async function makeAdmin(api) {
  const email = uniqueEmail('payadmin');
  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash('AdminPass123!', 10),
      name: 'Payments Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  const login = await api('POST', '/auth/login', { body: { email, password: 'AdminPass123!', portal: 'admin' } });
  assert.equal(login.status, 200, JSON.stringify(login.body));
  return login.body.accessToken;
}

async function deliver(api, p, orderId) {
  const res = await api('PATCH', `/orders/${orderId}/status`, {
    token: p.sellerToken,
    body: { status: 'DELIVERED' },
  });
  assert.equal(res.status, 200, JSON.stringify(res.body));
}

test('a signed capture holds the funds instead of paying the seller', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api);
    const { order, payment } = await makePayment(api, p);

    const { raw, eventId } = capturedBody(payment);
    const res = await api('POST', '/payments/webhook', {
      body: JSON.parse(raw),
    });
    // The helper serialises the body again, so sign what actually goes on the wire.
    assert.ok(res.status === 400, 'an unsigned callback must be refused');

    const signed = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sign(raw), 'x-razorpay-event-id': eventId },
      body: raw,
    });
    assert.equal(signed.status, 200);
    const payload = await signed.json();
    assert.equal(payload.status, 'HELD');

    const stored = await prisma.payment.findUnique({ where: { id: payment.id }, include: { events: true } });
    assert.equal(stored.status, 'HELD');
    assert.equal(stored.events.length, 3, 'intent, captured and held are each recorded');

    const fresh = await prisma.order.findUnique({ where: { id: order.id } });
    assert.equal(fresh.escrowStatus, 'ESCROW_SECURED');

    const ledger = await prisma.payoutLedger.count({ where: { paymentId: payment.id } });
    assert.equal(ledger, 0, 'the seller is not paid at capture time');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a duplicate callback changes nothing and still answers 200', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api);
    const { payment } = await makePayment(api, p);
    const { raw, eventId } = capturedBody(payment);

    const send = () => fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sign(raw), 'x-razorpay-event-id': eventId },
      body: raw,
    });

    assert.equal((await send()).status, 200);
    const second = await send();
    assert.equal(second.status, 200);
    assert.equal((await second.json()).duplicate, true);

    const events = await prisma.paymentEvent.count({ where: { paymentId: payment.id } });
    assert.equal(events, 3, 'the replay adds no events');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a callback for the wrong amount is recorded and changes no state', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api);
    const { payment } = await makePayment(api, p);
    const { raw, eventId } = capturedBody(payment, { amount: 1 });

    const res = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sign(raw), 'x-razorpay-event-id': eventId },
      body: raw,
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).mismatch, true);

    const stored = await prisma.payment.findUnique({ where: { id: payment.id } });
    assert.equal(stored.status, 'PENDING', 'money does not move on a mismatched amount');
    assert.ok(stored.failureReason);
    const mismatch = await prisma.paymentEvent.count({ where: { paymentId: payment.id, type: 'AMOUNT_MISMATCH' } });
    assert.equal(mismatch, 1);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a badly signed callback is refused and nothing is written', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api);
    const { payment } = await makePayment(api, p);
    const { raw, eventId } = capturedBody(payment);

    const res = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': 'deadbeef', 'x-razorpay-event-id': eventId },
      body: raw,
    });
    assert.equal(res.status, 400);
    const stored = await prisma.payment.findUnique({ where: { id: payment.id } });
    assert.equal(stored.status, 'PENDING');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a payment that never got a callback is recovered by reconciliation', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api);
    const { order, payment } = await makePayment(api, p);

    // The gateway has the money; we never heard about it.
    const captured = gateway._simulateCapture(payment.providerOrderId);
    assert.ok(captured, 'test gateway recorded the payment');

    const summary = await reconcilePayments({ gateway, olderThanMinutes: 0 });
    assert.ok(summary.checked >= 1);
    assert.ok(summary.recovered >= 1);

    const stored = await prisma.payment.findUnique({ where: { id: payment.id }, include: { events: true } });
    assert.equal(stored.status, 'HELD');
    assert.ok(stored.events.some((e) => e.source === 'RECONCILIATION'));

    const fresh = await prisma.order.findUnique({ where: { id: order.id } });
    assert.equal(fresh.escrowStatus, 'ESCROW_SECURED');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('releasing before delivery is refused, and release writes a balanced ledger row', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api, { quantity: 10, unitPrice: 1000 });
    const { order, payment } = await makePayment(api, p, 2);
    const { raw, eventId } = capturedBody(payment);
    await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sign(raw), 'x-razorpay-event-id': eventId },
      body: raw,
    });

    const early = await api('POST', `/payments/${payment.id}/release`, { token: p.buyerToken });
    assert.equal(early.status, 409, 'funds cannot be released before delivery');

    await deliver(api, p, order.id);

    const released = await api('POST', `/payments/${payment.id}/release`, { token: p.buyerToken });
    assert.equal(released.status, 200, JSON.stringify(released.body));
    assert.equal(released.body.payment.status, 'RELEASED');

    const ledger = await prisma.payoutLedger.findUnique({ where: { paymentId: payment.id } });
    assert.ok(ledger, 'a payout row exists for the seller');
    const gross = Number(ledger.gross);
    assert.equal(Number(ledger.commission), Number((gross * 0.05).toFixed(2)));
    assert.equal(Number(ledger.gstOnCommission), Number((Number(ledger.commission) * 0.18).toFixed(2)));
    assert.equal(
      Number((gross - Number(ledger.commission) - Number(ledger.gstOnCommission)).toFixed(2)),
      Number(ledger.net),
      'the ledger balances'
    );

    const again = await api('POST', `/payments/${payment.id}/release`, { token: p.buyerToken });
    assert.equal(again.status, 200);
    assert.equal(again.body.alreadyReleased, true);
    assert.equal(await prisma.payoutLedger.count({ where: { paymentId: payment.id } }), 1);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a refund after release voids the seller payout', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api, { quantity: 10, unitPrice: 1000 });
    const { order, payment } = await makePayment(api, p, 2);
    const { raw, eventId } = capturedBody(payment);
    await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sign(raw), 'x-razorpay-event-id': eventId },
      body: raw,
    });
    await deliver(api, p, order.id);
    await api('POST', `/payments/${payment.id}/release`, { token: p.buyerToken });
    const adminToken = await makeAdmin(api);

    const refund = await api('POST', `/payments/${payment.id}/refund`, {
      token: adminToken,
      body: { reason: 'Buyer returned the goods' },
    });
    assert.equal(refund.status, 200, JSON.stringify(refund.body));

    const ledger = await prisma.payoutLedger.findUnique({ where: { paymentId: payment.id } });
    assert.equal(ledger.status, 'VOID');
    const stored = await prisma.payment.findUnique({ where: { id: payment.id } });
    assert.equal(stored.status, 'REFUNDED');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('an admin refund on an unshipped order cancels it and returns the stock', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api, { quantity: 10, unitPrice: 1000 });
    const before = await prisma.inventoryItem.findUnique({ where: { id: p.itemId } });
    const { order, payment } = await makePayment(api, p, 2);
    const reserved = await prisma.inventoryItem.findUnique({ where: { id: p.itemId } });
    assert.equal(Number(reserved.quantity), Number(before.quantity) - 2, 'placing the order reserves the stock');
    const { raw, eventId } = capturedBody(payment);
    await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sign(raw), 'x-razorpay-event-id': eventId },
      body: raw,
    });
    const adminToken = await makeAdmin(api);

    const refund = await api('POST', `/payments/${payment.id}/refund`, {
      token: adminToken,
      body: { reason: 'Goods were not as described' },
    });
    assert.equal(refund.status, 200, JSON.stringify(refund.body));
    assert.equal(refund.body.orderClosed, true);

    const storedOrder = await prisma.order.findUnique({ where: { id: order.id } });
    assert.equal(storedOrder.status, 'CANCELLED', 'a refunded order must not stay live');
    const after = await prisma.inventoryItem.findUnique({ where: { id: p.itemId } });
    assert.equal(Number(after.quantity), Number(before.quantity), 'the stock is back on the listing');

    const events = await prisma.paymentEvent.findMany({ where: { paymentId: payment.id } });
    const refundEvent = events.find((e) => e.type === 'PAYMENT_REFUNDED');
    assert.ok(refundEvent, 'the refund is on the payment record');
    assert.equal(refundEvent.detail.reason, 'Goods were not as described');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a refund on a shipped order keeps the order status', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api, { quantity: 10, unitPrice: 1000 });
    const { order, payment } = await makePayment(api, p, 2);
    const { raw, eventId } = capturedBody(payment);
    await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sign(raw), 'x-razorpay-event-id': eventId },
      body: raw,
    });
    await api('PATCH', `/admin/orders/${order.id}/status`, {
      token: await makeAdmin(api),
      body: { status: 'IN_TRANSIT', trackingNumber: 'AWB123456' },
    });
    const adminToken = await makeAdmin(api);
    const refund = await api('POST', `/payments/${payment.id}/refund`, {
      token: adminToken,
      body: { reason: 'Buyer rejected the shipment on arrival' },
    });
    assert.equal(refund.status, 200, JSON.stringify(refund.body));
    assert.equal(refund.body.orderClosed, false);

    const storedOrder = await prisma.order.findUnique({ where: { id: order.id } });
    assert.equal(storedOrder.status, 'IN_TRANSIT', 'goods already moved, so the order status stays');
    const stored = await prisma.payment.findUnique({ where: { id: payment.id } });
    assert.equal(stored.status, 'REFUNDED');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a refund without a reason is refused', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api, { quantity: 10, unitPrice: 1000 });
    const { payment } = await makePayment(api, p, 2);
    const { raw, eventId } = capturedBody(payment);
    await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sign(raw), 'x-razorpay-event-id': eventId },
      body: raw,
    });
    const adminToken = await makeAdmin(api);
    const refund = await api('POST', `/payments/${payment.id}/refund`, {
      token: adminToken,
      body: { reason: '   ' },
    });
    assert.equal(refund.status, 400, JSON.stringify(refund.body));
    const stored = await prisma.payment.findUnique({ where: { id: payment.id } });
    assert.equal(stored.status, 'HELD', 'no money moved without a reason');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('the payout engine refuses to invent a commission rate', () => {
  assert.throws(
    () => computePayout({ grossAmount: 1000, commissionPercent: null }),
    /commission rate is not configured/i
  );
  const withRate = computePayout({ grossAmount: 1000, commissionPercent: '2.5' });
  assert.equal(withRate.commission, 25);
  assert.equal(withRate.gstOnCommission, 4.5);
  assert.equal(withRate.net, 970.5);
});

test('the payment config endpoint says what is still missing', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const p = await seedParties(api);
    const res = await api('GET', '/payments/config', { token: p.sellerToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.mode, 'test');
    assert.ok(Array.isArray(res.body.missingGateway));
    assert.ok(Array.isArray(res.body.missingPolicy));
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('the payout is the taxable value, not the goods GST the buyer paid', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    // A taxed category, so the order carries a goods GST line the seller is not owed.
    const { setGoodsGstRates } = await import('../src/services/platformSettings.js');
    await setGoodsGstRates({ 'Industrial Machinery': 18 });

    const p = await seedParties(api, { unitPrice: 1000 });
    const { order, payment } = await makePayment(api, p, 5);
    assert.ok(Number(order.goodsGstAmount) > 0, 'the order carries goods GST');

    const { raw, eventId } = capturedBody(payment);
    const signed = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sign(raw), 'x-razorpay-event-id': eventId },
      body: raw,
    });
    assert.equal(signed.status, 200);

    await deliver(api, p, order.id);
    const released = await api('POST', `/payments/${payment.id}/release`, { token: p.buyerToken });
    assert.equal(released.status, 200, JSON.stringify(released.body));

    const fresh = await prisma.order.findUnique({ where: { id: order.id } });
    const ledger = await prisma.payoutLedger.findUnique({ where: { paymentId: payment.id } });
    assert.equal(Number(ledger.gross), Number(fresh.subtotal), 'the seller is paid on the taxable value');
    assert.equal(
      Number(ledger.net),
      Number((Number(fresh.subtotal) - Number(fresh.commissionAmount) - Number(fresh.gstAmount)).toFixed(2)),
      'the payout is the taxable value less the commission and the GST on it, the same figure the seller page shows'
    );
    assert.ok(Number(ledger.net) < Number(fresh.totalAmount) - Number(fresh.goodsGstAmount),
      'the goods GST is not paid out to the seller');

    await setGoodsGstRates({ 'Industrial Machinery': 0 });
  } finally {
    await close();
    await prisma.$disconnect();
  }
});
