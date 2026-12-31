/**
 * Rupee formatting for text a person reads - notification copy, mostly.
 *
 * A notification that said "₹118000" and one that said "₹1,18,000" were both wrong: money on
 * this platform is shown with paise and Indian digit grouping, the same as every screen.
 */
export function formatINR(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '₹0.00';
  return `₹${number.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default { formatINR };
