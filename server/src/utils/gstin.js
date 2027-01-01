/**
 * GSTIN check, including the check digit.
 *
 * The shape check alone let "ABC123" through onto an invoice. A GSTIN is 15 characters: a 2-digit
 * state code, a 10-character PAN, the entity number, a fixed 'Z', and a check digit computed from
 * the other fourteen. This checks the shape and then recomputes the digit.
 */
const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SHAPE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function isValidGstin(value) {
  const gstin = String(value || '').trim().toUpperCase();
  if (!SHAPE.test(gstin)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const code = ALPHABET.indexOf(gstin[i]);
    if (code < 0) return false;
    const product = code * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  const check = (36 - (sum % 36)) % 36;
  return ALPHABET[check] === gstin[14];
}

export default isValidGstin;
