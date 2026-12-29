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
