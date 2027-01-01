/**
 * How a quantity is written on a screen.
 *
 * A listing carries its own unit: a lot of metal is sold in Kg, a lot of pumps in Units. The
 * public page used to say "units" for every listing, so a 90,000 Kg lot read "90,000 units",
 * and the same page wrote the quantity three ways ("500 units", "500.00 Units",
 * "Quantity (Units)"). One helper, so a page cannot drift from its own listing.
 */
export function unitName(unit) {
  const value = String(unit ?? '').trim();
  return value || 'Units';
}

export function unitLabel(unit, count) {
  const name = unitName(unit);
  // Only a counted unit has a plural form. "Kg", "Litre", "Box" and "Metre" read the same
  // whether there is one or a thousand of them.
  if (!/^units?$/i.test(name)) return name;
  return Number(count) === 1 ? 'unit' : 'units';
}

/** "1,200 Kg", "500 units". */
export function qtyLabel(unit, count, format) {
  const n = Number(count);
  const shown = typeof format === 'function'
    ? format(count)
    : new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Number.isFinite(n) ? n : 0);
  return `${shown} ${unitLabel(unit, count)}`;
}

export default qtyLabel;
