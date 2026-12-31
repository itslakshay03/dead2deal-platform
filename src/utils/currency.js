/**
 * One rupee formatter for the whole app.
 *
 * Every screen used to define its own copy with maximumFractionDigits: 0, which is why a
 * unit price of 5.4 rendered as "₹5.4" next to "₹1,25,000" elsewhere. Whole amounts stay
 * whole; amounts with paise show two decimals so a price never reads half-formatted.
 */
export const formatINR = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  const hasPaise = Math.round(Math.abs(n) * 100) % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  }).format(n);
};

export default formatINR;
