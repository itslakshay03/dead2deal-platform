/**
 * The category list a listing may use.
 *
 * The seller form and the marketplace filters have to agree on these names: a listing saved as
 * "Electrical Components" sat outside the "Electrical & Electronics" filter, so it was invisible
 * to anyone browsing that category and turned up under a heading nobody had chosen. The list
 * lives here so the server can refuse a category it does not know instead of storing it.
 */
export const LISTING_CATEGORIES = [
  'Industrial Machinery',
  'Electrical & Electronics',
  'Metals & Raw Materials',
  'Chemicals & Polymers',
  'Packaging Materials',
  'Automotive Components',
  'Furniture & Office Equipment',
  'Pharmaceuticals',
  'Textiles & Apparel',
  'Food & Beverages',
  'Construction & Infrastructure',
  'IT Equipment',
  'Other',
];

export default LISTING_CATEGORIES;
