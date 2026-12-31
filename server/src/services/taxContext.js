import { platformConfig } from '../config/payments.js';
import { getGoodsGstRates } from './platformSettings.js';

/**
 * Everything the tax lines on an order need, gathered in one place.
 *
 * The rate is the client's per-category GST rate, configured once. The place of supply is the
 * buyer's state; the split between CGST+SGST and IGST follows from comparing it with the seller's
 * state. When the rate or a state is missing the fields come back null and the invoice stays a
 * proforma, which is the honest answer: the platform cannot compute a tax it was never told.
 */
export async function taxContextFor(tx, { buyerId, sellerId, category = null, hsnCode = null }) {
  const [buyer, seller] = await Promise.all([
    tx.user.findUnique({ where: { id: buyerId }, select: { company: { select: { state: true, gstin: true, gstinStatus: true, companyName: true } } } }),
    tx.user.findUnique({ where: { id: sellerId }, select: { company: { select: { state: true, gstin: true, gstinStatus: true, companyName: true } } } }),
  ]);

  // The rate is the client's, entered per category in the admin desk. The environment value is a
  // fallback for a deployment that sets one rate outside the app.
  const savedRates = await getGoodsGstRates(tx);
  const configuredRate = platformConfig.goodsGstRatePercent;
  let rateForCategory = null;
  if (category && savedRates[category] !== undefined && savedRates[category] !== null) {
    rateForCategory = savedRates[category];
  } else if (configuredRate && typeof configuredRate === 'object') {
    rateForCategory = configuredRate[category] ?? null;
  } else if (configuredRate !== null && configuredRate !== undefined) {
    rateForCategory = configuredRate;
  }

  return {
    goodsGstRatePercent: rateForCategory === null ? null : Number(rateForCategory),
    buyerState: buyer?.company?.state || null,
    sellerState: seller?.company?.state || null,
    hsnCode: hsnCode || null,
    buyerGstin: buyer?.company?.gstin || null,
    buyerGstinVerified: buyer?.company?.gstinStatus === 'VERIFIED',
    sellerGstin: seller?.company?.gstin || null,
    sellerGstinVerified: seller?.company?.gstinStatus === 'VERIFIED',
  };
}

export default taxContextFor;

/**
 * The Indian financial year a date falls in, written the way an invoice quotes it: April to March.
 */
export function financialYearPeriod(at = new Date()) {
  const year = at.getUTCFullYear();
  const month = at.getUTCMonth() + 1;
  const start = month >= 4 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

/**
 * The next invoice number in the series for its financial year.
 *
 * The old number was six characters of the order id, which reads like a serial but is not one:
 * an accountant reconciling the books cannot tell a gap from a refund. This increments a counter
 * per financial year inside the caller's transaction, so two orders created at the same moment
 * cannot take the same number.
 */
export async function nextInvoiceNumber(tx, at = new Date()) {
  const period = financialYearPeriod(at);
  const rows = await tx.$queryRawUnsafe(
    `INSERT INTO "InvoiceCounter" ("period", "last") VALUES ($1, 1)
     ON CONFLICT ("period") DO UPDATE SET "last" = "InvoiceCounter"."last" + 1
     RETURNING "last"`,
    period
  );
  const serial = Number(rows[0].last);
  return `D2D/${period}/${String(serial).padStart(4, '0')}`;
}

/**
 * A human invoice number, assigned once the order exists.
 *
 * "#cmybodt7" is a database id, not something a buyer can quote to their accounts team. The
 * number is D2D/<year-month>/<six characters of the order id>: stable, unique per order and
 * readable on a phone call.
 */
export function invoiceNumberFor(order, at = new Date()) {
  const stamp = `${at.getUTCFullYear()}${String(at.getUTCMonth() + 1).padStart(2, '0')}`;
  return `D2D/${stamp}/${String(order.id).slice(-6).toUpperCase()}`;
}
