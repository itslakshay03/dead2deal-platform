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
