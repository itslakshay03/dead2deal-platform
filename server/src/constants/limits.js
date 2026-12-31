/**
 * One set of money and quantity bounds, used by the API and mirrored by the forms.
 *
 * Zero and negative values were already refused; nothing had an upper bound, so a listing could
 * carry 99,999,999,999 units and an RFQ could ask for a price of 999,999,999,999 per unit and then
 * print a nonsense total on the confirmation. These are ceilings, not business rules: they are set
 * far above any real surplus lot in this market.
 */
export const LIMITS = {
  LISTING_MAX_QUANTITY: 10_000_000,      // 1 crore units on a single listing
  LISTING_MAX_UNIT_PRICE: 100_000_000,   // Rs 10 crore per unit
  RFQ_MAX_QUANTITY: 10_000_000,
  RFQ_MAX_PRICE: 100_000_000,
};

export default LIMITS;
