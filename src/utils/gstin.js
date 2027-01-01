/**
 * GSTIN format and checksum validation (offline, no external service).
 *
 * A GSTIN is 15 characters:
 *   [0-2]  state code (01-38, plus 97 for Other Territory)
 *   [2-12] PAN of the registered person
 *   [12]   entity number for that PAN within the state
 *   [13]   'Z' by default
 *   [14]   checksum character
 *
 * The checksum is the standard GSTN mod-36 algorithm. This proves the number is well formed;
 * it does not prove the business exists or that the number belongs to them, which is what the
 * GSTN provider call in Phase 5 is for.
 */

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z][Z][0-9A-Z]$/;
const BASE36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const VALID_STATE_CODES = new Set([
  '01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16','17','18','19',
  '20','21','22','23','24','25','26','27','29','30','31','32','33','34','35','36','37','38','97','99',
]);

export function gstinChecksumChar(first14) {
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const value = BASE36.indexOf(first14[i]);
    if (value < 0) return null;
    const factor = i % 2 === 0 ? 1 : 2;
    const product = value * factor;
    sum += Math.floor(product / 36) + (product % 36);
  }
  return BASE36[(36 - (sum % 36)) % 36];
}

/**
 * @returns {{ valid: boolean, reason?: string, stateCode?: string, pan?: string }}
 */
export function validateGstin(input) {
  const value = String(input || '').trim().toUpperCase();

  if (!value) return { valid: false, reason: 'GSTIN is required.' };
  if (value.length !== 15) return { valid: false, reason: 'A GSTIN must be exactly 15 characters.' };
  if (!GSTIN_PATTERN.test(value)) {
    return { valid: false, reason: 'A GSTIN must look like 27AABCU9603R1ZM.' };
  }

  const stateCode = value.slice(0, 2);
  if (!VALID_STATE_CODES.has(stateCode)) {
    return { valid: false, reason: `Unknown GST state code "${stateCode}".` };
  }

  const expected = gstinChecksumChar(value.slice(0, 14));
  if (!expected || expected !== value[14]) {
    return { valid: false, reason: 'GSTIN checksum does not match; the number was probably typed wrong.' };
  }

  return { valid: true, stateCode, pan: value.slice(2, 12) };
}

/**
 * Convenience boolean for form and API validators, which only need to know whether the value can
 * go on a document.
 */
export function isValidGstin(input) {
  return validateGstin(input).valid;
}

export default { validateGstin, gstinChecksumChar, isValidGstin };
