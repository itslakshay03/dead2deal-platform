/**
 * "1 unit", "4 units".
 *
 * Notifications and dashboard rows read as sentences, and "Order ... received for 1 units of X"
 * is the kind of sentence that makes a platform look unfinished. One helper so every count in a
 * message agrees with its noun.
 */
export function units(count) {
  const n = Number(count) || 0;
  return `${n} unit${n === 1 ? '' : 's'}`;
}

export default units;

/**
 * "3 Kg", "1 unit", "500 units" - a quantity with the listing's own unit.
 *
 * Every notice used to say "units" whatever the listing was priced in, so a buyer was told about
 * "500 units" of a lot sold by weight.
 */
export function qtyWithUnit(unit, count) {
  const name = String(unit ?? '').trim() || 'Units';
  const n = Number(count) || 0;
  if (/^units?$/i.test(name)) return `${n} unit${n === 1 ? '' : 's'}`;
  return `${n} ${name}`;
}
