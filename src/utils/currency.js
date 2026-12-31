/**
 * One rupee formatter for the whole app.
 *
 * Every screen used to define its own copy with maximumFractionDigits: 0, which is why a
 * unit price of 5.4 rendered as "₹5.4" next to "₹1,25,000" elsewhere. Whole amounts stay
 * whole; amounts with paise show two decimals so a price never reads half-formatted.
 */
export const formatINR = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0.00';
  // Always two decimals: a page that showed ₹8,000 next to an invoice line of ₹8,000.00 made the
  // reader stop and compare. Money reads the same on screen as it does on the document.
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
};

export default formatINR;
