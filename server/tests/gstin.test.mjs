import test from 'node:test';
import assert from 'node:assert/strict';
import { validateGstin, gstinChecksumChar } from '../src/utils/gstin.js';

test('accepts real, checksum-valid GSTINs', () => {
  for (const gstin of ['27AAPFU0939F1ZV', '29AAGCB7383J1Z4', '07AAACC1206D1ZI', '24AAACC1206D1ZM']) {
    const result = validateGstin(gstin);
    assert.equal(result.valid, true, `${gstin} should be valid: ${result.reason}`);
  }
});

test('normalises case and surrounding whitespace', () => {
  assert.equal(validateGstin(' 27aapfu0939f1zv ').valid, true);
});

test('rejects a single-character typo through the checksum', () => {
  const result = validateGstin('27AAPFU0939F1ZX');
  assert.equal(result.valid, false);
  assert.match(result.reason, /checksum/i);
});

test('rejects the fabricated GSTINs that shipped in the seed data', () => {
  // These were invented for the demo companies; none of them pass the real checksum.
  for (const gstin of ['27AABCU9603R1ZM', '29AAACB2212M1Z0', '07AAACI9919K1ZR']) {
    assert.equal(validateGstin(gstin).valid, false, `${gstin} should fail`);
  }
});

test('rejects wrong length, unknown state code and bad shape', () => {
  assert.match(validateGstin('27AAPFU0939F1Z').reason, /15 characters/);
  assert.match(validateGstin('98AAPFU0939F1ZV').reason, /state code/i);
  assert.match(validateGstin('27AAPFU0939F1Z!').reason, /must look like/i);
  assert.match(validateGstin('').reason, /required/i);
});

test('checksum character matches the GSTN algorithm', () => {
  assert.equal(gstinChecksumChar('27AAPFU0939F1Z'), 'V');
  assert.equal(gstinChecksumChar('29AAGCB7383J1Z'), '4');
});

test('every GSTIN in the seed data passes our own validator', async () => {
  const fs = await import('node:fs/promises');
  const seed = await fs.readFile(new URL('../prisma/seed.js', import.meta.url), 'utf8');
  const gstins = [...seed.matchAll(/gstin:\s*'([^']+)'/g)].map((m) => m[1]);

  assert.ok(gstins.length >= 4, `expected to find the seeded GSTINs, found ${gstins.length}`);
  for (const gstin of gstins) {
    assert.equal(validateGstin(gstin).valid, true, `${gstin} should be checksum-valid`);
  }
});

/**
 * The four numbers the independent QA pass argued about, settled here for good.
 *
 * The check character is the GSTN modulus-36 digit: each of the first fourteen characters takes
 * its value in 0-9A-Z, is multiplied by a weight that alternates 1, 2 from the left, and each
 * product is folded back with floor(p / 36) + (p % 36). The total is completed to a multiple of
 * 36, and that index names the check character. Worked out for these bases that gives N, 0, 5
 * and V.
 *
 * A QA report claimed the correct character for 27AABCU9603R1Z was P and that the platform's own
 * placeholder 27AABCU9603R1ZM was valid. Both are wrong: P and M fail the real checksum, and the
 * validator was rejecting them correctly. The defect was the placeholder itself, which is now
 * 27AABCU9603R1ZN.
 */
test('the settled cases: real algorithm, not a reversed one', () => {
  assert.equal(gstinChecksumChar('27AABCU9603R1Z'), 'N');
  assert.equal(gstinChecksumChar('09AAACS1234A1Z'), '0');
  assert.equal(gstinChecksumChar('07AABCQ1234A1Z'), '5');
  assert.equal(gstinChecksumChar('27AAPFU0939F1Z'), 'V');

  assert.equal(validateGstin('27AABCU9603R1ZN').valid, true);
  assert.equal(validateGstin('09AAACS1234A1Z0').valid, true);
  assert.equal(validateGstin('07AABCQ1234A1Z5').valid, true);

  const p = validateGstin('27AABCU9603R1ZP');
  assert.equal(p.valid, false);
  assert.match(p.reason, /checksum/i);

  const m = validateGstin('27AABCU9603R1ZM');
  assert.equal(m.valid, false);
  assert.match(m.reason, /checksum/i);
});

test('real GSTINs published in GST documentation still validate', () => {
  // Reliance Industries' Maharashtra registration and the long-standing AAPFU example.
  for (const gstin of ['27AAACR5055K1Z7', '27AAPFU0939F1ZV']) {
    assert.equal(validateGstin(gstin).valid, true, `${gstin} should be valid`);
  }
});

test('the example shown to sellers is itself a valid GSTIN', () => {
  // The form and the API both show 27AABCU9603R1ZN as the shape to type. A placeholder that its
  // own validator refuses is how the last round started.
  assert.equal(validateGstin('27AABCU9603R1ZN').valid, true);
  // The shape hint names the same example, and that example has to pass this validator.
  const shapeHint = validateGstin('27AABCU9603R1Z!').reason;
  assert.match(shapeHint, /27AABCU9603R1ZN/);
});
