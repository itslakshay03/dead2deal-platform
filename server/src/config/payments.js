import { env } from './env.js';

/**
 * Payment configuration.
 *
 * Two kinds of value live here, and they are not the same thing:
 *
 * - Gateway wiring (keys, webhook secret, mode). Present or not; the gateway refuses to
 *   run in live mode without them.
 * - Client policy (commission rate, payout hold, platform GSTIN). There are deliberately
 *   NO defaults for these. A missing rate makes the payout engine refuse to compute rather
 *   than pick a number the client never agreed to.
 */
const isProduction = env.NODE_ENV === 'production';

export const paymentsConfig = {
  provider: process.env.PAYMENT_PROVIDER || 'razorpay',
  // Test mode is the default outside production. Live mode needs the client's keys.
  mode: process.env.PAYMENT_MODE || (isProduction ? 'live' : 'test'),
  keyId: process.env.RAZORPAY_KEY_ID || '',
  keySecret: process.env.RAZORPAY_KEY_SECRET || '',
  webhookSecret: process.env.PAYMENT_WEBHOOK_SECRET || (isProduction ? '' : 'dev-webhook-secret'),
  currency: 'INR',
  apiBase: process.env.RAZORPAY_API_BASE || 'https://api.razorpay.com/v1',
};

export const platformConfig = {
  // Awaiting the client's numbers. No defaults, on purpose.
  commissionPercent: process.env.PLATFORM_COMMISSION_PERCENT || null,
  payoutHoldDays: process.env.PAYOUT_HOLD_DAYS || null,
  gstin: process.env.PLATFORM_GSTIN || null,
  legalName: process.env.PLATFORM_LEGAL_NAME || null,
  // Statutory rate on the platform's own service fee, not a commercial choice.
  gstRatePercent: process.env.PLATFORM_GST_RATE_PERCENT || '18',
  // Where that rate came from. 'default' means nobody set it: it is the platform's own figure,
  // not one the client supplied, and the admin desk says so instead of showing a confirmed rate.
  gstRatePercentSource: process.env.PLATFORM_GST_RATE_PERCENT ? 'config' : 'default',
  // GST on the goods themselves is the client's rate, usually per HSN/category. Unset means the
  // invoice cannot compute it and stays a proforma rather than printing a guessed rate. Accepts
  // either one rate or a JSON map of category -> rate.
  goodsGstRatePercent: (() => {
    const raw = process.env.PLATFORM_GOODS_GST_RATE_PERCENT;
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : Number(raw);
    } catch {
      return Number(raw) || null;
    }
  })(),
};

export class PaymentConfigError extends Error {
  constructor(message, missing = []) {
    super(message);
    this.name = 'PaymentConfigError';
    this.statusCode = 409;
    this.code = 'PAYMENT_CONFIG_MISSING';
    this.missing = missing;
  }
}

/** What the client still has to give us before live money can move. */
export function missingGatewayConfig() {
  const missing = [];
  if (!paymentsConfig.keyId) missing.push('RAZORPAY_KEY_ID');
  if (!paymentsConfig.keySecret) missing.push('RAZORPAY_KEY_SECRET');
  if (!paymentsConfig.webhookSecret) missing.push('PAYMENT_WEBHOOK_SECRET');
  return missing;
}

export function missingPolicyConfig() {
  const missing = [];
  if (!platformConfig.commissionPercent) missing.push('PLATFORM_COMMISSION_PERCENT');
  if (!platformConfig.payoutHoldDays) missing.push('PAYOUT_HOLD_DAYS');
  if (!platformConfig.gstin) missing.push('PLATFORM_GSTIN');
  return missing;
}

/**
 * Whether the demo shortcut on a payment may run at all.
 *
 * POST /payments/:id/simulate marks a payment captured without a gateway. That is how the
 * checkout is exercised in test mode, and it must not exist once the gateway is live: a buyer who
 * can capture their own payment has paid nothing while the order moves. This is a mode check, not
 * a flag on the route, so the refusal holds whatever a deployment's environment says about
 * anything else.
 */
export function demoPaymentShortcutAllowed() {
  return paymentsConfig.mode === 'test';
}

export function assertLiveReady() {
  if (paymentsConfig.mode !== 'live') return;
  const missing = missingGatewayConfig();
  if (missing.length) {
    throw new PaymentConfigError(
      `Live payments are not configured. Missing: ${missing.join(', ')}.`,
      missing
    );
  }
}
