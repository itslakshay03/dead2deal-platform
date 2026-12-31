import { platformConfig } from '../config/payments.js';

/**
 * The price breakdown an order carries for the rest of its life.
 *
 * The commission and GST rates are the platform's settings at the moment the order is placed.
 * They are copied onto the order so a later settings change cannot move the money on a deal that
 * already exists. When a setting is unset the field is null: the payout path already refuses to
 * compute without a rate, and a zero or a guessed default would be worse than a refusal.
 */
export function priceBreakdownFor({ unitPrice, quantity }) {
  const subtotal = Math.round(Number(unitPrice) * Number(quantity) * 100) / 100;
  const commissionPercent = platformConfig.commissionPercent ? Number(platformConfig.commissionPercent) : null;
  const gstRatePercent = platformConfig.gstRatePercent ? Number(platformConfig.gstRatePercent) : null;

  const commissionAmount =
    commissionPercent === null ? null : Math.round(subtotal * commissionPercent) / 100;
  const gstAmount =
    commissionAmount === null || gstRatePercent === null
      ? null
      : Math.round(commissionAmount * gstRatePercent) / 100;

  return {
    unitPrice: Math.round(Number(unitPrice) * 100) / 100,
    subtotal,
    commissionPercent,
    commissionAmount,
    gstRatePercent,
    gstAmount,
  };
}

export default priceBreakdownFor;
