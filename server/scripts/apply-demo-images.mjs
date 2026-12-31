#!/usr/bin/env node
/**
 * Gives the seeded demo listings a photo.
 *
 * Every seeded lot was published with an empty image array, so the marketplace and the listing
 * page showed a "No photo" box on all 59 cards. Each category gets one clean, license-safe
 * industrial photo (Pexels licence: free for commercial use, no attribution required) chosen for
 * the category and checked for brand marks, so no real company's product or logo is presented as
 * stock on this platform.
 *
 * Dry run by default. `--apply` writes. Only rows whose id starts with "seed-" are touched, and
 * only rows that have no image yet, so running it twice changes nothing.
 */
import { db } from '../src/config/db.js';

const APPLY = process.argv.includes('--apply');

const px = (id) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1200`;

const CATEGORY_IMAGES = {
  'Industrial Machinery': [px(28752152)],          // gears, bearings and machine parts on a bench
  'Electrical & Electronics': [px(34194564)],      // electric motor, no visible branding
  'Metals & Raw Materials': [px(38280705)],        // coils of drawn wire
  'Chemicals & Polymers': [px(39874186)],          // steel drums
  'Packaging Materials': [px(34221998)],           // stacked cardboard cartons
  'Automotive Components': [px(21854072)],         // gears and machined parts
  'Furniture & Office Equipment': [px(12703092)],  // office desks and chairs
  'Pharmaceuticals': [px(3873147)],                // blister packs
  'Textiles & Apparel': [px(36226281)],            // yarn cones
  'Food & Beverages': [px(36423812)],              // bottles on a filling line
  'Construction & Infrastructure': [px(36532625)], // rebar and a poured foundation
  'IT Equipment': [px(5203849)],                   // a server rack aisle, no branding
  // Rows still carrying the old category name; rename-demo-catalogue.mjs normalises them.
  'Electrical Components': [px(34194564)],
};

const rows = await db.inventoryItem.findMany({
  where: { id: { startsWith: 'seed-' } },
  select: { id: true, category: true, images: true },
});

const missing = rows.filter((r) => !Array.isArray(r.images) || r.images.length === 0);
console.log(`seeded listings: ${rows.length}, without a photo: ${missing.length}`);

const byCategory = new Map();
for (const row of missing) {
  const images = CATEGORY_IMAGES[row.category];
  if (!images) {
    console.log(`no image mapped for category "${row.category}" (${row.id})`);
    continue;
  }
  byCategory.set(row.category, (byCategory.get(row.category) || 0) + 1);
  if (APPLY) {
    await db.inventoryItem.update({ where: { id: row.id }, data: { images } });
  }
}

for (const [category, count] of byCategory) {
  console.log(`${APPLY ? 'set' : 'would set'} ${count} x ${category}`);
}

if (APPLY) {
  const left = await db.inventoryItem.count({
    where: { id: { startsWith: 'seed-' }, images: { equals: [] } },
  });
  console.log(`seeded listings still without a photo: ${left}`);
} else {
  console.log('dry run - pass --apply to write');
}

await db.$disconnect();
