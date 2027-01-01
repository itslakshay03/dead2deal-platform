/**
 * Indian state names, their GST codes, and the short forms people type in an address.
 *
 * The buyer's state decides whether a sale is intra-state (CGST + SGST) or inter-state (IGST), so
 * it is worth finding even when the company record has no state: the GSTIN on the order carries
 * it in its first two digits, and the delivery address usually ends with it.
 */
export const GSTIN_STATE_CODES = {
  '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh',
  '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
  '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur',
  '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal',
  '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
  '26': 'Dadra & Nagar Haveli and Daman & Diu', '27': 'Maharashtra', '29': 'Karnataka',
  '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry',
  '35': 'Andaman & Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh',
  '97': 'Other Territory',
};

/** Post-office abbreviations and the spellings people actually type. */
const STATE_ALIASES = {
  'jammu and kashmir': 'Jammu & Kashmir', 'j&k': 'Jammu & Kashmir', 'jk': 'Jammu & Kashmir',
  'himachal pradesh': 'Himachal Pradesh', 'hp': 'Himachal Pradesh',
  'punjab': 'Punjab', 'pb': 'Punjab',
  'chandigarh': 'Chandigarh', 'ch': 'Chandigarh',
  'uttarakhand': 'Uttarakhand', 'uk': 'Uttarakhand', 'ua': 'Uttarakhand',
  'haryana': 'Haryana', 'hr': 'Haryana',
  'delhi': 'Delhi', 'dl': 'Delhi', 'new delhi': 'Delhi',
  'rajasthan': 'Rajasthan', 'rj': 'Rajasthan',
  'uttar pradesh': 'Uttar Pradesh', 'up': 'Uttar Pradesh',
  'bihar': 'Bihar', 'br': 'Bihar',
  'sikkim': 'Sikkim', 'sk': 'Sikkim',
  'arunachal pradesh': 'Arunachal Pradesh', 'ar': 'Arunachal Pradesh',
  'nagaland': 'Nagaland', 'nl': 'Nagaland',
  'manipur': 'Manipur', 'mn': 'Manipur',
  'mizoram': 'Mizoram', 'mz': 'Mizoram',
  'tripura': 'Tripura', 'tr': 'Tripura',
  'meghalaya': 'Meghalaya', 'ml': 'Meghalaya',
  'assam': 'Assam', 'as': 'Assam',
  'west bengal': 'West Bengal', 'wb': 'West Bengal',
  'jharkhand': 'Jharkhand', 'jh': 'Jharkhand',
  'odisha': 'Odisha', 'orissa': 'Odisha', 'od': 'Odisha',
  'chhattisgarh': 'Chhattisgarh', 'cg': 'Chhattisgarh',
  'madhya pradesh': 'Madhya Pradesh', 'mp': 'Madhya Pradesh',
  'gujarat': 'Gujarat', 'gj': 'Gujarat',
  'dadra and nagar haveli': 'Dadra & Nagar Haveli and Daman & Diu', 'dn': 'Dadra & Nagar Haveli and Daman & Diu',
  'daman and diu': 'Dadra & Nagar Haveli and Daman & Diu', 'dd': 'Dadra & Nagar Haveli and Daman & Diu',
  'maharashtra': 'Maharashtra', 'mh': 'Maharashtra',
  'karnataka': 'Karnataka', 'ka': 'Karnataka',
  'goa': 'Goa', 'ga': 'Goa',
  'lakshadweep': 'Lakshadweep', 'ld': 'Lakshadweep',
  'kerala': 'Kerala', 'kl': 'Kerala',
  'tamil nadu': 'Tamil Nadu', 'tn': 'Tamil Nadu',
  'puducherry': 'Puducherry', 'pondicherry': 'Puducherry', 'py': 'Puducherry',
  'andaman and nicobar islands': 'Andaman & Nicobar Islands', 'an': 'Andaman & Nicobar Islands',
  'telangana': 'Telangana', 'ts': 'Telangana', 'tg': 'Telangana',
  'andhra pradesh': 'Andhra Pradesh', 'ap': 'Andhra Pradesh',
  'ladakh': 'Ladakh', 'la': 'Ladakh',
};

/** The state a GSTIN belongs to, from its first two digits. */
export function stateFromGstin(gstin) {
  const code = String(gstin || '').trim().slice(0, 2);
  return GSTIN_STATE_CODES[code] || null;
}

/**
 * The state named in a delivery address, e.g. "Plot 7, Sector 63, Noida, Uttar Pradesh 201301"
 * or the short form "Ghaziabad, UP 201010". Full names win over short forms, so "Madhya Pradesh"
 * is not read as "MP" somewhere else in the string.
 */
export function stateFromAddress(address) {
  const text = ` ${String(address || '').toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ')} `;
  if (text.trim().length === 0) return null;

  const fullNames = Object.keys(STATE_ALIASES).filter((key) => key.length > 2);
  for (const key of fullNames) {
    if (text.includes(` ${key} `)) return STATE_ALIASES[key];
  }
  for (const token of text.trim().split(' ')) {
    const hit = STATE_ALIASES[token];
    if (hit) return hit;
  }
  return null;
}

/**
 * The supplier's state for a tax split.
 *
 * A supplier's registered place of business is the state code on their GSTIN. The state typed on
 * the company record is a hand-entered field and can be blank or wrong, so it is only a fallback
 * for a company with no GSTIN. Where the stock happens to sit (the listing's city) says nothing
 * about the supplier: a Delhi dealer can hold stock in a Noida warehouse and still supply from
 * Delhi, which makes the sale inter-state.
 */
export function supplierStateFrom(company) {
  const fromGstin = stateFromGstin(company?.gstin);
  if (fromGstin) return fromGstin;
  const typed = company?.state ? String(company.state).trim() : '';
  return typed || null;
}

/**
 * The place of supply for goods: the state the goods are delivered to. The state stored on the
 * order and the buyer's company state are fallbacks for an address that does not name one.
 */
export function placeOfSupplyFrom({ shippingAddress = null, storedPlaceOfSupply = null, buyerCompanyState = null } = {}) {
  const fromAddress = stateFromAddress(shippingAddress);
  if (fromAddress) return fromAddress;
  const stored = storedPlaceOfSupply ? String(storedPlaceOfSupply).trim() : '';
  if (stored) return stored;
  const buyerState = buyerCompanyState ? String(buyerCompanyState).trim() : '';
  return buyerState || null;
}

/**
 * The supplier's state, with the source that produced it.
 *
 * The chain stops at the first that resolves: the GSTIN's state code, then the company's typed
 * state, then the state of the seller's own listing on that order, then a state already stored for
 * the supplier. A seller with no GSTIN is normal here (KYC pending), and a seller whose record has
 * no state at all is not a reason to leave an invoice without its tax line - so the listing is a
 * real fallback, and the caller says which rung was used.
 */
export function resolveSupplierState({ company = null, listingLocation = null, storedSupplierState = null } = {}) {
  const fromGstin = stateFromGstin(company?.gstin);
  if (fromGstin) return { state: fromGstin, source: 'gstin' };
  const typed = company?.state ? String(company.state).trim() : '';
  if (typed) return { state: typed, source: 'company' };
  const fromListing = stateFromAddress(listingLocation);
  if (fromListing) return { state: fromListing, source: 'listing' };
  const stored = storedSupplierState ? String(storedSupplierState).trim() : '';
  if (stored) return { state: stored, source: 'stored' };
  return { state: null, source: null };
}

/** The place of supply, with the source that produced it: delivery address, stored, buyer record. */
export function resolvePlaceOfSupply({ shippingAddress = null, storedPlaceOfSupply = null, buyerCompanyState = null } = {}) {
  const fromAddress = stateFromAddress(shippingAddress);
  if (fromAddress) return { state: fromAddress, source: 'delivery address' };
  const stored = storedPlaceOfSupply ? String(storedPlaceOfSupply).trim() : '';
  if (stored) return { state: stored, source: 'stored place of supply' };
  const buyer = buyerCompanyState ? String(buyerCompanyState).trim() : '';
  if (buyer) return { state: buyer, source: 'buyer company record' };
  return { state: null, source: null };
}

export default {
  GSTIN_STATE_CODES, stateFromGstin, stateFromAddress, supplierStateFrom, placeOfSupplyFrom,
  resolveSupplierState, resolvePlaceOfSupply,
};
