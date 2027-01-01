import crypto from 'node:crypto';
import { db } from '../../config/db.js';
import { gateway as defaultGateway } from './gateway.js';
import { platformConfig, PaymentConfigError } from '../../config/payments.js';
import orderRepository from '../../repositories/orderRepository.js';
import { auditLogRepository } from '../../repositories/auditLogRepository.js';
import notificationRepository from '../../repositories/notificationRepository.js';

/**
 * The payment engine.
 *
 * Rules this file exists to enforce:
 * - Money never moves on an unverified callback.
 * - Every state change is an append-only PaymentEvent row, in the same transaction.
 * - Illegal transitions are refused, not silently coerced.
 * - The seller is never paid at capture time: funds sit HELD until release.
 * - The commission rate and payout hold are the client's numbers. If they are not set,
 *   the payout engine refuses instead of inventing a rate.
 */

const TRANSITIONS = {
  PENDING: ['PAID', 'FAILED'],
  PAID: ['HELD', 'REFUNDED', 'FAILED'],
  HELD: ['RELEASED', 'REFUNDED'],
  RELEASED: ['REFUNDED'],
  REFUNDED: [],
  // A failed attempt is not the end of the order: the buyer tries again with a new gateway order
  // on the same payment row. Without this the only way out of a failed payment was to cancel the
  // order and place a new one.
  FAILED: ['PENDING'],
};

const toPaise = (value) => Math.round(Number(value) * 100);
const toRupees = (paise) => Number((paise / 100).toFixed(2));

export class PaymentStateError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PaymentStateError';
    this.statusCode = 409;
    this.code = 'PAYMENT_STATE_INVALID';
  }
}

export function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

async function applyTransition(tx, payment, to, meta = {}) {
  if (!canTransition(payment.status, to)) {
    throw new PaymentStateError(`A payment cannot go from ${payment.status} to ${to}.`);
  }
  const now = new Date();
  const stamp = {
    PAID: { paidAt: now },
    HELD: { heldAt: now },
    RELEASED: { releasedAt: now },
    REFUNDED: { refundedAt: now },
  }[to] || {};

  const updated = await tx.payment.update({
    where: { id: payment.id },
    data: { status: to, ...stamp },
  });

  await tx.paymentEvent.create({
    data: {
      paymentId: payment.id,
      type: meta.type || `STATUS_${to}`,
      fromStatus: payment.status,
      toStatus: to,
      source: meta.source || 'API',
      signatureOk: meta.signatureOk ?? null,
      providerEventId: meta.providerEventId ?? null,
      amount: meta.amount ?? null,
      detail: meta.detail ?? undefined,
    },
  });

  return updated;
}

/** Fee maths in paise, so nothing drifts. Refuses without the client's rate. */
export function computePayout({ grossAmount, commissionPercent, gstRatePercent = '18' }) {
  if (commissionPercent === null || commissionPercent === undefined || commissionPercent === '') {
    throw new PaymentConfigError(
      'The commission rate is not configured, so a payout cannot be computed.',
      ['PLATFORM_COMMISSION_PERCENT']
    );
  }
  const gross = toPaise(grossAmount);
  const rate = Number(commissionPercent);
  const commission = Math.round((gross * rate) / 100);
  const gst = Math.round((commission * Number(gstRatePercent)) / 100);
  const net = gross - commission - gst;
  return {
    gross: toRupees(gross),
    commissionRate: rate,
    commission: toRupees(commission),
    gstOnCommission: toRupees(gst),
    net: toRupees(net),
  };
}

/** Create (or return) the payment intent for an order the buyer owns. */
export async function createIntent({ orderId, userId, idempotencyKey, gateway = defaultGateway }) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) {
    const err = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }
  if (order.buyerId !== userId) {
    const err = new Error('Forbidden. This order belongs to another buyer.');
    err.statusCode = 403;
    throw err;
  }
  if (order.status === 'CANCELLED') {
    throw new PaymentStateError('A cancelled order cannot be paid.');
  }

  const existing = await db.payment.findUnique({ where: { orderId } });
  if (existing) {
    if (existing.status !== 'FAILED') return { payment: existing, reused: true };

    // The first attempt failed at the gateway. Paying again means a fresh gateway order (the old
    // one cannot be captured), back to PENDING on the same payment row, with a new idempotency
    // key so a client retrying the intent does not collide with the dead one.
    const retryOrder = await gateway.createOrder({
      amount: Number(order.totalAmount),
      currency: 'INR',
      receipt: order.id,
    });
    const reopened = await db.$transaction(async (tx) => {
      const current = await tx.payment.findUnique({ where: { id: existing.id } });
      // Two taps on "pay again" must not open two gateway orders.
      if (current.status !== 'FAILED') return current;
      const row = await applyTransition(tx, current, 'PENDING', {
        type: 'PAYMENT_RETRY_STARTED',
        source: 'API',
        amount: Number(current.amount),
        detail: {
          providerOrderId: retryOrder.id,
          previousProviderOrderId: current.providerOrderId,
          previousFailureReason: current.failureReason || null,
        },
      });
      return tx.payment.update({
        where: { id: row.id },
        data: {
          providerOrderId: retryOrder.id,
          providerPaymentId: null,
          failureReason: null,
        },
      });
    });
    return { payment: reopened, reused: false };
  }

  const key = idempotencyKey || crypto.randomUUID();
  const keyClash = await db.payment.findUnique({ where: { idempotencyKey: key } });
  if (keyClash) return { payment: keyClash, reused: true };

  const amount = Number(order.totalAmount);
  const created = await gateway.createOrder({ amount, currency: 'INR', receipt: order.id });

  const payment = await db.$transaction(async (tx) => {
    const row = await tx.payment.create({
      data: {
        orderId: order.id,
        provider: gateway.name,
        providerOrderId: created.id,
        amount,
        currency: created.currency || 'INR',
        idempotencyKey: key,
        status: 'PENDING',
      },
    });
    await tx.paymentEvent.create({
      data: {
        paymentId: row.id,
        type: 'INTENT_CREATED',
        toStatus: 'PENDING',
        source: 'API',
        amount,
        detail: { providerOrderId: created.id, mode: gateway.mode },
      },
    });
    return row;
  });

  return { payment, reused: false };
}

/**
 * Handle a gateway callback. The signature is checked before the payload is read, the
 * event id makes a duplicate a no-op, and the amount is checked against what we asked for.
 */
export async function handleWebhook({ rawBody, signature, eventId, gateway = defaultGateway }) {
  const verification = gateway.verifyWebhook({ rawBody, signature });
  if (!verification.ok) {
    const err = new Error('Webhook signature could not be verified.');
    err.statusCode = 400;
    throw err;
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    const err = new Error('Webhook body is not valid JSON.');
    err.statusCode = 400;
    throw err;
  }

  const entity = payload?.payload?.payment?.entity || {};
  const providerOrderId = entity.order_id;
  const providerEventId = eventId || payload?.id || null;

  if (!providerOrderId) return { handled: false, reason: 'no_order_id' };

  const payment = await db.payment.findUnique({ where: { providerOrderId } });
  if (!payment) return { handled: false, reason: 'unknown_order' };

  if (providerEventId) {
    const seen = await db.paymentEvent.findUnique({ where: { providerEventId } });
    if (seen) return { handled: true, duplicate: true, paymentId: payment.id };
  }

  const captured = payload.event === 'payment.captured' || entity.status === 'captured';
  const failed = payload.event === 'payment.failed' || entity.status === 'failed';

  // Amount and currency must match the intent. A mismatch is recorded and changes nothing.
  const amountMatches = entity.amount === undefined || toPaise(payment.amount) === Number(entity.amount);
  const currencyMatches = !entity.currency || entity.currency === payment.currency;
  if (!amountMatches || !currencyMatches) {
    await db.paymentEvent.create({
      data: {
        paymentId: payment.id,
        type: 'AMOUNT_MISMATCH',
        fromStatus: payment.status,
        toStatus: payment.status,
        source: 'WEBHOOK',
        signatureOk: true,
        providerEventId,
        amount: entity.amount ? toRupees(Number(entity.amount)) : null,
        detail: {
          expectedAmount: Number(payment.amount),
          receivedAmount: entity.amount ? toRupees(Number(entity.amount)) : null,
          expectedCurrency: payment.currency,
          receivedCurrency: entity.currency || null,
        },
      },
    });
    await db.payment.update({
      where: { id: payment.id },
      data: { failureReason: 'Gateway amount or currency did not match the intent.' },
    });
    return { handled: true, mismatch: true, paymentId: payment.id };
  }

  if (captured) {
    const result = await db.$transaction(async (tx) => {
      const current = await tx.payment.findUnique({ where: { id: payment.id } });
      let row = current;
      if (row.status === 'PENDING') {
        row = await applyTransition(tx, row, 'PAID', {
          type: 'PAYMENT_CAPTURED',
          source: 'WEBHOOK',
          signatureOk: true,
          providerEventId,
          amount: Number(row.amount),
        });
      }
      if (row.status === 'PAID') {
        row = await applyTransition(tx, row, 'HELD', {
          type: 'FUNDS_HELD',
          source: 'WEBHOOK',
          signatureOk: true,
        });
      }
      if (entity.id) {
        await tx.payment.update({ where: { id: row.id }, data: { providerPaymentId: entity.id } });
      }

      // Escrow follows the money this platform actually recorded, not the arrival of a callback.
      // A capture that lands on a payment which can no longer become PAID (it already failed, or
      // was refunded) used to secure the escrow anyway: the order then read "held in escrow" with
      // no funds behind it, and the dispatch guard - which reads this flag - let the goods leave.
      const moneyRecorded = ['PAID', 'HELD', 'RELEASED'].includes(String(row.status));
      if (moneyRecorded) {
        await tx.order.update({ where: { id: row.orderId }, data: { escrowStatus: 'ESCROW_SECURED' } });
      } else {
        // Still written down: the desk has to be able to see that the gateway reported a capture
        // this order could not take.
        await tx.paymentEvent.create({
          data: {
            paymentId: row.id,
            type: 'CAPTURE_IGNORED',
            fromStatus: row.status,
            toStatus: row.status,
            source: 'WEBHOOK',
            signatureOk: true,
            providerEventId,
            amount: Number(row.amount),
            detail: { reason: `payment is ${row.status}, so this capture moves nothing` },
          },
        });
      }
      return { row, moneyRecorded };
    });
    return {
      handled: true,
      paymentId: result.row.id,
      status: result.row.status,
      escrowSecured: result.moneyRecorded,
    };
  }

  if (failed) {
    const result = await db.$transaction(async (tx) => {
      const current = await tx.payment.findUnique({ where: { id: payment.id } });
      if (current.status !== 'PENDING') return current;
      const row = await applyTransition(tx, current, 'FAILED', {
        type: 'PAYMENT_FAILED',
        source: 'WEBHOOK',
        signatureOk: true,
        providerEventId,
        detail: { reason: entity.error_description || entity.error_code || null },
      });
      return row;
    });
    return { handled: true, paymentId: result.id, status: result.status };
  }

  return { handled: false, reason: 'unhandled_event' };
}

/** Delivery confirmed: release the held funds and write the seller's ledger row. */
export async function releasePayment({ paymentId, actorId, actorRole }) {
  const payment = await db.payment.findUnique({ where: { id: paymentId }, include: { order: true } });
  if (!payment) {
    const err = new Error('Payment not found.');
    err.statusCode = 404;
    throw err;
  }
  const isBuyer = payment.order.buyerId === actorId;
  const isAdmin = actorRole === 'ADMIN';
  if (!isBuyer && !isAdmin) {
    const err = new Error('Forbidden. Only the buyer or an admin can confirm delivery.');
    err.statusCode = 403;
    throw err;
  }
  if (!['DELIVERED', 'COMPLETED'].includes(payment.order.status) && !isAdmin) {
    throw new PaymentStateError('Funds are released after the buyer confirms delivery.');
  }
  if (payment.status === 'RELEASED') return { payment, alreadyReleased: true };

  // An open dispute freezes the money. Only an admin resolution can unfreeze it, and the
  // resolution writes the escrow state the release path then follows.
  const openDisputes = await db.$queryRaw`
    SELECT "id" FROM "Dispute"
    WHERE "orderId" = ${payment.orderId} AND "status" IN ('OPEN', 'UNDER_REVIEW')
    LIMIT 1
  `.catch(() => []);
  if (openDisputes.length && !isAdmin) {
    throw new PaymentStateError('This order has an open dispute, so funds cannot be released until an admin resolves it.');
  }

  // The payout is the taxable value of the goods less the commission and the GST on it. Goods GST
  // is collected for the government and is not the seller's money - the seller's own order page
  // says so - but the payout used to be computed on the whole payment, which handed the seller the
  // goods GST as well and charged commission on it: the page said "You receive Rs. 8,704.25" and
  // the ledger paid out Rs. 10,271.01 on the same order.
  const goodsGst = payment.order.goodsGstAmount === null || payment.order.goodsGstAmount === undefined
    ? 0
    : Number(payment.order.goodsGstAmount);
  const taxableValue = payment.order.subtotal === null || payment.order.subtotal === undefined
    ? Math.max(Number(payment.amount) - goodsGst, 0)
    : Number(payment.order.subtotal);

  // The order's own frozen rates win. A deal struck when the commission was 5% pays out at 5%
  // even if the platform has since changed it; the settings are the fallback only for orders
  // created before the breakdown existed, which carry null.
  const payout = computePayout({
    grossAmount: taxableValue,
    commissionPercent:
      payment.order.commissionPercent !== null && payment.order.commissionPercent !== undefined
        ? payment.order.commissionPercent.toString()
        : platformConfig.commissionPercent,
    gstRatePercent:
      payment.order.gstRatePercent !== null && payment.order.gstRatePercent !== undefined
        ? payment.order.gstRatePercent.toString()
        : platformConfig.gstRatePercent,
  });

  const result = await db.$transaction(async (tx) => {
    const current = await tx.payment.findUnique({ where: { id: paymentId } });
    const row = await applyTransition(tx, current, 'RELEASED', {
      type: 'FUNDS_RELEASED',
      source: 'API',
      amount: Number(current.amount),
      detail: payout,
    });
    await tx.payoutLedger.create({
      data: {
        paymentId: row.id,
        sellerId: payment.order.sellerId,
        gross: payout.gross,
        commissionRate: payout.commissionRate,
        commission: payout.commission,
        gstOnCommission: payout.gstOnCommission,
        net: payout.net,
        status: 'PENDING',
      },
    });
    await tx.order.update({ where: { id: row.orderId }, data: { escrowStatus: 'PAYOUT_RELEASED' } });
    return row;
  });

  return { payment: result, payout };
}

/** Refund, from held funds or after release (which voids the seller's ledger row). */
export async function refundPayment({ paymentId, amount, reason, actorRole, actorUserId = null }) {
  if (actorRole !== 'ADMIN') {
    const err = new Error('Forbidden. Only an admin can refund a payment.');
    err.statusCode = 403;
    throw err;
  }
  const payment = await db.payment.findUnique({ where: { id: paymentId } });
  if (!payment) {
    const err = new Error('Payment not found.');
    err.statusCode = 404;
    throw err;
  }
  if (!payment.providerPaymentId) throw new PaymentStateError('This payment was never captured, so it cannot be refunded.');
  // A refund is money leaving the platform, so it carries a reason in the record.
  const refundReason = typeof reason === 'string' ? reason.trim() : '';
  if (!refundReason) {
    const err = new Error('A refund needs a reason, so the record says why the money went back.');
    err.statusCode = 400;
    throw err;
  }
  // Check the state before the gateway is called: a second refund must not move money
  // at the provider and only then fail here.
  if (!canTransition(payment.status, 'REFUNDED')) {
    const message =
      payment.status === 'REFUNDED'
        ? 'This payment has already been refunded.'
        : `A payment in ${payment.status} cannot be refunded.`;
    throw new PaymentStateError(message);
  }
  const refundAmount = amount ? Number(amount) : Number(payment.amount);
  if (toPaise(refundAmount) > toPaise(payment.amount)) {
    throw new PaymentStateError('A refund cannot be larger than the payment.');
  }

  const gateway = defaultGateway;
  const refundResult = await gateway.refund({
    providerPaymentId: payment.providerPaymentId,
    amount: refundAmount,
  });

  const result = await db.$transaction(async (tx) => {
    const current = await tx.payment.findUnique({ where: { id: paymentId } });
    const row = await applyTransition(tx, current, 'REFUNDED', {
      type: 'PAYMENT_REFUNDED',
      source: 'API',
      amount: refundAmount,
      detail: { reason: refundReason, providerRefundId: refundResult.id, previousStatus: current.status },
    });
    if (current.status === 'RELEASED') {
      await tx.payoutLedger.updateMany({ where: { paymentId: row.id }, data: { status: 'VOID' } });
    }
    await tx.order.update({ where: { id: row.orderId }, data: { escrowStatus: 'ESCROW_PENDING' } });

    // A refunded order must not look live. Before dispatch it closes and the stock goes back on
    // the listing; once it has shipped the order keeps its status, because the goods are with the
    // buyer or the carrier, but the refund still lands on the record.
    const order = await tx.order.findUnique({ where: { id: row.orderId } });
    let orderClosed = false;
    if (order) {
      const shipped = Boolean(order.trackingNumber)
        || ['IN_TRANSIT', 'DISPATCHED', 'SHIPPED', 'DELIVERED', 'COMPLETED'].includes(String(order.status || ''))
        || ['DISPATCHED', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED'].includes(String(order.fulfillmentStatus || ''));
      if (order.status !== 'CANCELLED' && !shipped) {
        await tx.inventoryItem.update({
          where: { id: order.inventoryItemId },
          data: { quantity: { increment: Number(order.quantity) } },
        });
        await tx.inventoryItem.updateMany({
          where: { id: order.inventoryItemId, status: 'SOLD' },
          data: { status: 'ACTIVE' },
        });
        await tx.order.update({ where: { id: order.id }, data: { status: 'CANCELLED' } });
        await orderRepository.addStatusEvent(order.id, {
          status: 'CANCELLED',
          actorRole: actorRole || 'ADMIN',
          note: `Refunded: ${refundReason.slice(0, 400)}`,
        }, tx);
        orderClosed = true;
      }
      return { row, orderClosed, previousStatus: current.status, order: { id: order.id, status: order.status, invoiceNumber: order.invoiceNumber, buyerId: order.buyerId, sellerId: order.sellerId, shipped } };
    }
    return { row, orderClosed, previousStatus: current.status, order: null };
  });

  const { row, orderClosed, previousStatus, order } = result;

  if (actorUserId) {
    await auditLogRepository
      .create({
        adminUserId: actorUserId,
        action: 'PAYMENT_REFUNDED',
        entityType: 'PAYMENT',
        entityId: row.id,
        metadata: {
          orderId: row.orderId,
          amount: refundAmount,
          reason: refundReason,
          previousStatus,
          providerRefundId: refundResult.id,
          orderClosed,
          orderStatus: orderClosed ? 'CANCELLED' : (order?.status ?? null),
        },
      })
      .catch(() => null);
  }

  if (order) {
    const label = order.invoiceNumber || `#${order.id.slice(0, 8)}`;
    const forOps = orderClosed
      ? `Order ${label} was refunded and cancelled. The stock is back on the listing.`
      : `Order ${label} was refunded. The order keeps its status because it has already shipped.`;
    await notificationRepository
      .create({ userId: order.buyerId, type: 'PAYMENT_REFUNDED', title: `Refund issued for ${label}`, message: forOps })
      .catch(() => null);
    await notificationRepository
      .create({ userId: order.sellerId, type: 'PAYMENT_REFUNDED', title: `Refund issued for ${label}`, message: forOps })
      .catch(() => null);
  }

  return { payment: row, refund: refundResult, orderClosed, orderStatus: orderClosed ? 'CANCELLED' : (order?.status ?? null) };
}

/** A payment that succeeded at the gateway but never reached us by callback. */
export async function reconcilePayments({ gateway = defaultGateway, olderThanMinutes = 10, limit = 50 } = {}) {
  const cutoff = new Date(Date.now() - olderThanMinutes * 60 * 1000);
  const pending = await db.payment.findMany({
    where: { status: 'PENDING', createdAt: { lt: cutoff } },
    take: limit,
  });

  const summary = { checked: pending.length, recovered: 0, stillPending: 0, failed: 0 };
  for (const payment of pending) {
    let payments = [];
    try {
      payments = await gateway.fetchOrderPayments(payment.providerOrderId);
    } catch {
      summary.failed += 1;
      continue;
    }
    const captured = payments.find((p) => p.status === 'captured');
    if (!captured) {
      summary.stillPending += 1;
      continue;
    }
    if (toPaise(payment.amount) !== Number(captured.amount)) {
      await db.paymentEvent.create({
        data: {
          paymentId: payment.id,
          type: 'AMOUNT_MISMATCH',
          fromStatus: payment.status,
          toStatus: payment.status,
          source: 'RECONCILIATION',
          amount: toRupees(Number(captured.amount)),
          detail: { expectedAmount: Number(payment.amount), receivedAmount: toRupees(Number(captured.amount)) },
        },
      });
      summary.failed += 1;
      continue;
    }
    await db.$transaction(async (tx) => {
      let row = await tx.payment.findUnique({ where: { id: payment.id } });
      row = await applyTransition(tx, row, 'PAID', {
        type: 'PAYMENT_RECONCILED',
        source: 'RECONCILIATION',
        signatureOk: null,
        amount: Number(row.amount),
        detail: { providerPaymentId: captured.id },
      });
      row = await applyTransition(tx, row, 'HELD', { type: 'FUNDS_HELD', source: 'RECONCILIATION' });
      await tx.payment.update({ where: { id: row.id }, data: { providerPaymentId: captured.id } });
      await tx.order.update({ where: { id: row.orderId }, data: { escrowStatus: 'ESCROW_SECURED' } });
    });
    summary.recovered += 1;
  }
  return summary;
}

export async function getPaymentForUser({ paymentId, userId, role }) {
  const payment = await db.payment.findUnique({
    where: { id: paymentId },
    include: { order: true, events: { orderBy: { createdAt: 'asc' } }, payoutLedger: true },
  });
  if (!payment) {
    const err = new Error('Payment not found.');
    err.statusCode = 404;
    throw err;
  }
  const allowed = role === 'ADMIN' || payment.order.buyerId === userId || payment.order.sellerId === userId;
  if (!allowed) {
    const err = new Error('Forbidden.');
    err.statusCode = 403;
    throw err;
  }
  return payment;
}
