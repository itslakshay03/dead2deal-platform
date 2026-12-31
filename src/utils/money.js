/**
 * What the seller actually receives for an order.
 *
 * The base is the taxable value of the goods, never the tax-inclusive total: goods GST is
 * collected for the government and passes through the platform. Keeping this in one place stops
 * the list, the order page and the admin desk from drifting apart.
 */
export function sellerPayout(order) {
  if (!order || order.commissionAmount === null || order.commissionAmount === undefined) return null;
  const base = Number(order.subtotal ?? order.totalAmount ?? 0);
  const commission = Number(order.commissionAmount || 0);
  const commissionGst = Number(order.gstAmount || 0);
  return Math.round((base - commission - commissionGst) * 100) / 100;
}

export default sellerPayout;
