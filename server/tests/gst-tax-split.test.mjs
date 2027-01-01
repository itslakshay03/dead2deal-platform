import test from 'node:test';
import assert from 'node:assert/strict';
import { supplierStateFrom, placeOfSupplyFrom, stateFromGstin } from '../src/utils/gstStates.js';

/**
 * Which tax an invoice carries is decided by the supplier's state against the place of supply.
 * The supplier's state is the state code on their GSTIN, not the city the stock sits in, and not
 * a hand-typed company field when a GSTIN exists. These are the cases that got it wrong.
 */

test('the supplier state comes from the GSTIN state code', () => {
  // 07 is Delhi. The company record is contradictory: city Ghaziabad, state not set.
  assert.equal(supplierStateFrom({ gstin: '07AABCQ1234A1Z5', city: 'Ghaziabad', state: null }), 'Delhi');
  assert.equal(supplierStateFrom({ gstin: '09AABCU9603R1ZN', state: 'Uttar Pradesh' }), 'Uttar Pradesh');
  assert.equal(supplierStateFrom({ gstin: '27AABCU9603R1ZN', state: 'Karnataka' }), 'Maharashtra');
});

test('without a GSTIN the typed company state is used', () => {
  assert.equal(supplierStateFrom({ gstin: null, state: 'Uttar Pradesh' }), 'Uttar Pradesh');
  assert.equal(supplierStateFrom({ gstin: '', state: '  Gujarat ' }), 'Gujarat');
  assert.equal(supplierStateFrom({ gstin: null, state: null }), null);
  assert.equal(supplierStateFrom(undefined), null);
});

test('the place of supply is the delivery address state', () => {
  assert.equal(placeOfSupplyFrom({ shippingAddress: 'A-42 Sector 62, Noida, Uttar Pradesh 201309' }), 'Uttar Pradesh');
  assert.equal(placeOfSupplyFrom({ shippingAddress: 'Plot 7, Sector 63, Noida, UP 201301' }), 'Uttar Pradesh');
  // The address wins over a stored value that disagrees with it.
  assert.equal(placeOfSupplyFrom({ shippingAddress: 'Sector 5, Ghaziabad, UP 201010', storedPlaceOfSupply: 'Delhi' }), 'Uttar Pradesh');
});

test('with no state in the address the stored place of supply, then the buyer company, is used', () => {
  assert.equal(placeOfSupplyFrom({ shippingAddress: 'Warehouse 4, Gate 2', storedPlaceOfSupply: 'Uttar Pradesh' }), 'Uttar Pradesh');
  assert.equal(placeOfSupplyFrom({ shippingAddress: '', storedPlaceOfSupply: null, buyerCompanyState: 'Karnataka' }), 'Karnataka');
  assert.equal(placeOfSupplyFrom({}), null);
});

test('a Delhi supplier delivering to Noida is inter-state, whatever the listing city says', () => {
  const supplierState = supplierStateFrom({ gstin: '07AABCQ1234A1Z5', city: 'Ghaziabad', state: null });
  const placeOfSupply = placeOfSupplyFrom({ shippingAddress: 'A-42 Sector 62, Noida, Uttar Pradesh 201309' });
  assert.equal(supplierState, 'Delhi');
  assert.equal(placeOfSupply, 'Uttar Pradesh');
  assert.notEqual(supplierState.toLowerCase(), placeOfSupply.toLowerCase(), 'this supply is inter-state: IGST');
});

test('a Maharashtra supplier delivering within Maharashtra is intra-state', () => {
  const supplierState = supplierStateFrom({ gstin: '27AABCU9603R1ZN', state: 'Gujarat' });
  const placeOfSupply = placeOfSupplyFrom({ shippingAddress: 'Plot 12, Andheri East, Mumbai, Maharashtra 400069' });
  assert.equal(supplierState, 'Maharashtra');
  assert.equal(supplierState.toLowerCase(), placeOfSupply.toLowerCase(), 'this supply is intra-state: CGST+SGST');
});

test('an unusable GSTIN falls back instead of inventing a state', () => {
  assert.equal(stateFromGstin('XXAABCQ1234A1Z5'), null);
  assert.equal(supplierStateFrom({ gstin: 'XXAABCQ1234A1Z5', state: 'Delhi' }), 'Delhi');
  assert.equal(supplierStateFrom({ gstin: 'XXAABCQ1234A1Z5', state: null }), null);
});
