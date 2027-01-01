import {
  createIntent,
  handleWebhook,
  releasePayment,
  refundPayment,
  reconcilePayments,
  getPaymentForUser,
} from '../services/payments/paymentService.js';
import { db } from '../config/db.js';
import {
  paymentsConfig,
  missingGatewayConfig,
  missingPolicyConfig,
  demoPaymentShortcutAllowed,
} from '../config/payments.js';

const fail = (res, err) => {
  const status = err.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: err.message,
    ...(err.code ? { code: err.code } : {}),
    ...(err.missing ? { missing: err.missing } : {}),
  });
};

export const paymentController = {
  /** POST /payments/intent - the server prices the intent from the order, never the client. */
  async createIntent(req, res, next) {
    try {
      const { orderId, idempotencyKey } = req.body || {};
      if (!orderId) return res.status(400).json({ success: false, message: 'orderId is required.' });
      const { payment, reused } = await createIntent({
        orderId,
        userId: req.user.id,
        idempotencyKey,
      });
      res.status(reused ? 200 : 201).json({ success: true, reused, payment });
    } catch (err) {
      if (err.statusCode) return fail(res, err);
      next(err);
    }
  },

  /** POST /payments/webhook - unauthenticated by design; the signature is the authentication. */
  async webhook(req, res, next) {
    try {
      const rawBody = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body || {});
      const signature =
        req.get('x-razorpay-signature') || req.get('x-webhook-signature') || req.get('x-signature');
      const eventId = req.get('x-razorpay-event-id') || null;
      const result = await handleWebhook({ rawBody, signature, eventId });
      // 200 on duplicates and unknown orders so the gateway stops retrying.
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      if (err.statusCode) return fail(res, err);
      next(err);
    }
  },

  async getOne(req, res, next) {
    try {
      const payment = await getPaymentForUser({
        paymentId: req.params.id,
        userId: req.user.id,
        role: req.user.role,
      });
      res.status(200).json({ success: true, payment });
    } catch (err) {
      if (err.statusCode) return fail(res, err);
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const where = req.user.role === 'ADMIN' ? {} : { order: { OR: [{ buyerId: req.user.id }, { sellerId: req.user.id }] } };
      const payments = await db.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: Math.min(Number(req.query.limit) || 50, 100),
        include: { order: { select: { id: true, status: true, escrowStatus: true } } },
      });
      res.status(200).json({ success: true, count: payments.length, payments });
    } catch (err) {
      next(err);
    }
  },

  /** POST /payments/:id/release - buyer confirms delivery, funds move to the seller. */
  async release(req, res, next) {
    try {
      const result = await releasePayment({
        paymentId: req.params.id,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      if (err.statusCode) return fail(res, err);
      next(err);
    }
  },

  async refund(req, res, next) {
    try {
      const result = await refundPayment({
        paymentId: req.params.id,
        amount: req.body?.amount,
        reason: req.body?.reason,
        actorRole: req.user.role,
        actorUserId: req.user.id,
      });
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      if (err.statusCode) return fail(res, err);
      next(err);
    }
  },

  async reconcile(req, res, next) {
    try {
      const summary = await reconcilePayments({
        olderThanMinutes: Number(req.body?.olderThanMinutes) || 10,
      });
      res.status(200).json({ success: true, ...summary });
    } catch (err) {
      if (err.statusCode) return fail(res, err);
      next(err);
    }
  },

  /**
   * POST /payments/:id/simulate - test mode only. It builds the same signed callback the
   * gateway would send and runs it through the same verification path, so the flow can be
   * exercised end to end without a live account. In live mode this route does not exist.
   */
  async simulate(req, res, next) {
    try {
      // Hard-disabled in live mode, not merely hidden in the UI: the route answers 404 before it
      // reads a payment, so no caller can capture their own money against a live gateway.
      if (!demoPaymentShortcutAllowed()) {
        return res.status(404).json({ success: false, message: 'Not found.' });
      }
      const payment = await db.payment.findUnique({ where: { id: req.params.id }, include: { order: true } });
      if (!payment) return res.status(404).json({ success: false, message: 'Payment not found.' });

      // Only the buyer on this order (or an admin) may settle it, even in test mode.
      const isBuyer = payment.order?.buyerId === req.user.id;
      if (!isBuyer && req.user.role !== 'ADMIN') {
        return res.status(403).json({ success: false, message: 'Only the buyer on this order can complete this payment.' });
      }

      const { signTestCallback } = await import('../services/payments/gateway.js');
      const { raw, signature, eventId } = signTestCallback(payment, req.body?.outcome || 'captured');
      const result = await handleWebhook({ rawBody: raw, signature, eventId });
      res.status(200).json({ success: true, testMode: true, ...result });
    } catch (err) {
      if (err.statusCode) return fail(res, err);
      next(err);
    }
  },

  /** What the platform can and cannot do with money right now. */
  async config(req, res) {
    res.status(200).json({
      success: true,
      mode: paymentsConfig.mode,
      provider: paymentsConfig.provider,
      currency: paymentsConfig.currency,
      liveReady: missingGatewayConfig().length === 0,
      missingGateway: missingGatewayConfig(),
      missingPolicy: missingPolicyConfig(),
    });
  },

  async payoutLedger(req, res, next) {
    try {
      const where = req.user.role === 'ADMIN' ? {} : { sellerId: req.user.id };
      const rows = await db.payoutLedger.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      res.status(200).json({ success: true, count: rows.length, payouts: rows });
    } catch (err) {
      next(err);
    }
  },
};

export default paymentController;
