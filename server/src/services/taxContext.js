import { platformConfig } from '../config/payments.js';
import { getGoodsGstRates } from './platformSettings.js';

/** The state each GSTIN prefix belongs to, for the cross-check above. */
const GSTIN_STATE_CODES = {
  '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh',
  '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
  '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur',
  '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal',
  '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
  '26': 'Dadra & Nagar Haveli and Daman & Diu', '27': 'Maharashtra', '29': 'Karnataka',
  '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry',
  '35': 'Andaman & Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh',
};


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

  // A GSTIN's first two digits are the state code. The company's own state field is typed by hand
  // and can be wrong, which turns an inter-state sale into a CGST+SGST one and prints the wrong
  // tax. When the two disagree the GSTIN wins and the disagreement is logged for the desk.
  const stateFromGstin = (gstin) => GSTIN_STATE_CODES[String(gstin || '').slice(0, 2)] || null;
  const buyerStateFromGstin = stateFromGstin(buyer?.company?.gstin);
  const sellerStateFromGstin = stateFromGstin(seller?.company?.gstin);
  if (buyerStateFromGstin && buyer?.company?.state && buyerStateFromGstin.toLowerCase() !== String(buyer.company.state).trim().toLowerCase()) {
    console.warn(`GST state mismatch: buyer company ${buyer.company.companyName} says "${buyer.company.state}" but GSTIN ${buyer.company.gstin} is ${buyerStateFromGstin}. Using the GSTIN.`);
  }
  if (sellerStateFromGstin && seller?.company?.state && sellerStateFromGstin.toLowerCase() !== String(seller.company.state).trim().toLowerCase()) {
    console.warn(`GST state mismatch: seller company ${seller.company.companyName} says "${seller.company.state}" but GSTIN ${seller.company.gstin} is ${sellerStateFromGstin}. Using the GSTIN.`);
  }

  return {
    goodsGstRatePercent: rateForCategory === null ? null : Number(rateForCategory),
    buyerState: buyerStateFromGstin || buyer?.company?.state || null,
    sellerState: sellerStateFromGstin || seller?.company?.state || null,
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
