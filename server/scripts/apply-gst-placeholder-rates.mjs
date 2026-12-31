/**
 * Seed a placeholder GST rate on the goods for every listing category.
 *
 * Why: the order path refuses to price an order in a category with no rate configured, so on a
 * fresh deployment only the categories someone had typed a rate for could be ordered at all. The
 * demo needs every category to reach checkout, so this writes 18% everywhere and records that the
 * value is a placeholder. The admin desk shows that notice until the client saves their own rates.
 *
 * Idempotent: run it again and it rewrites the same numbers.
 *   DATABASE_URL=... node server/scripts/apply-gst-placeholder-rates.mjs
 */
import { db } from '../src/config/db.js';
import { LISTING_CATEGORIES } from '../src/constants/categories.js';
import { setGoodsGstRates, getGoodsGstRates, getGoodsGstRateSource } from '../src/services/platformSettings.js';

const PLACEHOLDER_RATE = 18;

const rates = {};
for (const category of LISTING_CATEGORIES) rates[category] = PLACEHOLDER_RATE;

const saved = await setGoodsGstRates(rates, db, 'placeholder');
console.log('saved categories:', Object.keys(saved).length);
console.log('read back:', JSON.stringify(await getGoodsGstRates()));
console.log('source:', await getGoodsGstRateSource());
process.exit(0);
