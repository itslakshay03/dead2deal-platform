import { platformConfig } from '../config/payments.js';

/**
 * The price breakdown an order carries for the rest of its life.
 *
 * The commission and GST rates are the platform's settings at the moment the order is placed.
 * They are copied onto the order so a later settings change cannot move the money on a deal that
 * already exists. When a setting is unset the field is null: the payout path already refuses to
 * compute without a rate, and a zero or a guessed default would be worse than a refusal.
 */
export function priceBreakdownFor({ unitPrice, quantity, goodsGstRatePercent = null, buyerState = null, sellerState = null, hsnCode = null, freightAmount = null }) {
  const subtotal = Math.round(Number(unitPrice) * Number(quantity) * 100) / 100;
  const commissionPercent = platformConfig.commissionPercent ? Number(platformConfig.commissionPercent) : null;
  const gstRatePercent = platformConfig.gstRatePercent ? Number(platformConfig.gstRatePercent) : null;

  const commissionAmount =
    commissionPercent === null ? null : Math.round(subtotal * commissionPercent) / 100;
  const gstAmount =
    commissionAmount === null || gstRatePercent === null
      ? null
      : Math.round(commissionAmount * gstRatePercent) / 100;

  // Tax on the goods. The rate is the client's per-category rate, not a statutory default: without
  // it the amounts stay null and the document is a proforma. The split follows the place of supply -
  // same state as the seller means CGST + SGST, a different state means IGST.
  const goodsRate = goodsGstRatePercent === null || goodsGstRatePercent === undefined
    ? null
    : Number(goodsGstRatePercent);
  const goodsGstAmount = goodsRate === null ? null : Math.round(subtotal * goodsRate) / 100;
  const sameState =
    buyerState && sellerState
      ? String(buyerState).trim().toLowerCase() === String(sellerState).trim().toLowerCase()
      : null;
  // Both halves are rounded, but only one of them is: rounding each half separately can add a
  // paisa to the invoice (3 x 250.50 gives GST 135.27, and 67.64 + 67.64 = 135.28). The second
  // half is the remainder, so the two lines always add up to the GST on the goods.
  const cgstAmount = goodsGstAmount === null || sameState === null ? null : sameState ? Math.round(goodsGstAmount * 50) / 100 : null;
  const sgstAmount = cgstAmount === null ? null : Math.round((goodsGstAmount - cgstAmount) * 100) / 100;
  const igstAmount = goodsGstAmount === null || sameState === null ? null : sameState ? null : goodsGstAmount;

  // What the buyer is asked to pay. Goods GST and freight are part of it: printing a tax line on
  // the invoice while charging the untaxed subtotal is the platform under-collecting its own tax.
  const freight = freightAmount === null || freightAmount === undefined ? null : Math.round(Number(freightAmount) * 100) / 100;
  const totalAmount = Math.round((subtotal + (goodsGstAmount || 0) + (freight || 0)) * 100) / 100;

  return {
    unitPrice: Math.round(Number(unitPrice) * 100) / 100,
    subtotal,
    totalAmount,
    commissionPercent,
    commissionAmount,
    gstRatePercent,
    gstAmount,
    hsnCode: hsnCode || null,
    placeOfSupply: buyerState || null,
    goodsGstRatePercent: goodsRate,
    goodsGstAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    freightAmount: freight,
  };
}

export default priceBreakdownFor;
