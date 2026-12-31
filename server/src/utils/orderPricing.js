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
  const cgstAmount = goodsGstAmount === null || sameState === null ? null : sameState ? Math.round(goodsGstAmount * 50) / 100 : null;
  const sgstAmount = cgstAmount;
  const igstAmount = goodsGstAmount === null || sameState === null ? null : sameState ? null : goodsGstAmount;

  return {
    unitPrice: Math.round(Number(unitPrice) * 100) / 100,
    subtotal,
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
    freightAmount: freightAmount === null ? null : Math.round(Number(freightAmount) * 100) / 100,
  };
}

export default priceBreakdownFor;
