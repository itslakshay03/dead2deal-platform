import { readFileSync } from 'node:fs';

/**
 * The category list a listing may use, read from the same file the site's filters use.
 *
 * Keeping two lists meant the server accepted categories the filters never offered: listings in
 * "Construction & Infrastructure" and "IT Equipment" were live but unreachable by browsing.
 * `shared/categories.json` is the single source; the server refuses anything not on it.
 */
const shared = JSON.parse(
  readFileSync(new URL('../../../shared/categories.json', import.meta.url), 'utf8')
);

export const LISTING_CATEGORIES = shared.map((category) => category.name);

export default LISTING_CATEGORIES;
