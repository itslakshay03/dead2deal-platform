import { platformConfig } from '../config/payments.js';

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

  const configuredRate = platformConfig.goodsGstRatePercent;
  const rateForCategory =
    configuredRate && typeof configuredRate === 'object'
      ? configuredRate[category] ?? null
      : configuredRate ?? null;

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
