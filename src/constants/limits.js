// Mirrors server/src/constants/limits.js. The server refuses these; the forms stop them earlier
// and say why, so a seller or buyer is not left with a bare "Validation failed".
export const LIMITS = {
  LISTING_MAX_QUANTITY: 10000000,
  LISTING_MAX_UNIT_PRICE: 100000000,
  RFQ_MAX_QUANTITY: 10000000,
  RFQ_MAX_PRICE: 100000000,
};

export const formatLimit = (value) => value.toLocaleString('en-IN');

export default LIMITS;
