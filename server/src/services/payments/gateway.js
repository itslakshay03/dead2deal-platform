import crypto from 'node:crypto';
import { paymentsConfig } from '../../config/payments.js';

/**
 * Gateway adapter.
 *
 * One interface, two drivers: a test driver that behaves like the real one without a
 * network, and the live driver. Everything above this file is written against the
 * interface, so switching provider or mode is configuration, not a rewrite.
 *
 * Interface: createOrder, verifyWebhook, fetchOrderPayments, refund.
 */
const sign = (secret, body) => crypto.createHmac('sha256', secret).update(body).digest('hex');

export function verifySignature({ secret, body, signature }) {
  if (!secret || !signature) return false;
  const expected = sign(secret, body);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function testGateway() {
  // Orders created by this driver, so reconciliation has something real to read back.
  const orders = new Map();

  return {
    name: 'razorpay',
    mode: 'test',

    async createOrder({ amount, currency = 'INR', receipt }) {
      const id = `order_test_${crypto.randomBytes(8).toString('hex')}`;
      orders.set(id, { id, amount: Math.round(amount * 100), currency, receipt, payments: [] });
      return { id, amount: Math.round(amount * 100), currency };
    },

    verifyWebhook({ rawBody, signature }) {
      const ok = verifySignature({
        secret: paymentsConfig.webhookSecret,
        body: rawBody,
        signature,
      });
      return { ok };
    },

    /** Test-only: pretend the gateway captured a payment for this order. */
    _simulateCapture(orderId, { paymentId = `pay_test_${crypto.randomBytes(6).toString('hex')}` } = {}) {
      const order = orders.get(orderId);
      if (!order) return null;
      const payment = { id: paymentId, order_id: orderId, amount: order.amount, currency: order.currency, status: 'captured' };
      order.payments.push(payment);
      return payment;
    },

    async fetchOrderPayments(orderId) {
      const order = orders.get(orderId);
      return order ? order.payments : [];
    },

    async refund({ providerPaymentId, amount }) {
      return { id: `rfnd_test_${crypto.randomBytes(6).toString('hex')}`, payment_id: providerPaymentId, amount: Math.round(amount * 100), status: 'processed' };
    },
  };
}

function liveGateway() {
  const auth = () => 'Basic ' + Buffer.from(`${paymentsConfig.keyId}:${paymentsConfig.keySecret}`).toString('base64');

  const call = async (path, init = {}) => {
    const res = await fetch(`${paymentsConfig.apiBase}${path}`, {
      ...init,
      headers: { Authorization: auth(), 'Content-Type': 'application/json', ...(init.headers || {}) },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = body?.error?.description || `Gateway refused the request (${res.status}).`;
      const err = new Error(message);
      err.statusCode = 502;
      throw err;
    }
    return body;
  };

  return {
    name: 'razorpay',
    mode: 'live',

    async createOrder({ amount, currency = 'INR', receipt }) {
      const order = await call('/orders', {
        method: 'POST',
        body: JSON.stringify({ amount: Math.round(amount * 100), currency, receipt }),
      });
      return { id: order.id, amount: order.amount, currency: order.currency };
    },

    verifyWebhook({ rawBody, signature }) {
      return { ok: verifySignature({ secret: paymentsConfig.webhookSecret, body: rawBody, signature }) };
    },

    async fetchOrderPayments(orderId) {
      const body = await call(`/orders/${encodeURIComponent(orderId)}/payments`);
      return body.items || [];
    },

    async refund({ providerPaymentId, amount }) {
      return await call(`/payments/${encodeURIComponent(providerPaymentId)}/refund`, {
        method: 'POST',
        body: JSON.stringify({ amount: Math.round(amount * 100) }),
      });
    },
  };
}

/**
 * Test-mode helper: produce the exact body and signature the gateway would send for this
 * payment, so tests and the test-mode simulate route go through the real verification path.
 */
export function signTestCallback(payment, outcome = 'captured') {
  const eventId = `evt_test_${crypto.randomBytes(8).toString('hex')}`;
  const body = {
    event: outcome === 'captured' ? 'payment.captured' : 'payment.failed',
    payload: {
      payment: {
        entity: {
          id: payment.providerPaymentId || `pay_test_${crypto.randomBytes(6).toString('hex')}`,
          order_id: payment.providerOrderId,
          amount: Math.round(Number(payment.amount) * 100),
          currency: payment.currency,
          status: outcome,
        },
      },
    },
  };
  const raw = JSON.stringify(body);
  return { raw, signature: sign(paymentsConfig.webhookSecret, raw), eventId };
}

export function createGateway(config = paymentsConfig) {
  return config.mode === 'live' ? liveGateway() : testGateway();
}

export const gateway = createGateway();
