#!/usr/bin/env node
/**
 * Replaces real manufacturer brands on the demo listings with fictional ones.
 *
 * The seeded catalogue describes surplus lots "made by" real companies - Godrej, Siemens, Tata
 * Steel, Cipla and so on - which is a fabricated listing presenting a real brand's product as
 * available. The demo keeps its shape (a pump is still a pump, a breaker still a breaker) and the
 * brand becomes invented, so nothing claims a real company's goods are on this platform.
 *
 * Dry run by default. `--apply` writes. Only rows whose id starts with "seed-" are touched.
 */
import { db } from '../src/config/db.js';

const APPLY = process.argv.includes('--apply');

const BRANDS = {
  'Godrej': 'Goverdhan',
  'Reliance': 'Reliant Polymers',
  'KSB': 'Kaveri',
  'Kirloskar': 'Kiran Pumps',
  'Tata Steel': 'Tapti Steel',
  'Hindalco': 'Hindan Aluminium',
  'Dell': 'Deltron',
  'Siemens': 'Suryan Electric',
  'Cisco': 'Cirrus Networks',
  'HP': 'Hindustan Peripherals',
  'Ratnamani': 'Ratnagiri Tubes',
  'UltraTech': 'Ultracrete',
  'Yuken': 'Yukon Hydraulics',
  'Premier': 'Prabhat',
  'L&T Valves': 'Laxmi Valves',
  'GACL': 'Ganpati Alkalis',
  'L&T': 'Lakhan Engineering',
  'Cosmo': 'Kosmo Polymers',
  'SAIL': 'Sagar Steel',
  'Exide': 'Voltcell',
  'Hero': 'Veer Motors',
  'Cummins': 'Cimco Engines',
  'Valeo': 'Valmo',
  'Cipla': 'Cipra Labs',
  'Uflex': 'Uniflex',
  'Polycab': 'Polystar Cables',
  'MRF': 'Mrida Rubber',
  'JSW': 'Jivan Steel',
  'Schneider': 'Shreyas Electric',
  'ABB': 'Arcline',
  'Havells': 'Copperline',
  'Schott': 'Shardul Glassware',
  'APC': 'Aparna Power',
  'Atlas Copco': 'Ambika Compressors',
  'Bosch': 'Bhavya Auto Systems',
  'Crompton': 'Chandrika Electricals',
  'Elgi': 'Ekagra Compressors',
  'Featherlite': 'Falguni Seating',
  'Finolex': 'Falguna Cables',
  'Grundfos': 'Girija Pumps',
  'HMT': 'Harsh Machine Tools',
  'Jungbunzlauer': 'Jeevan Fermentation',
  'Kronos': 'Ketaki Pigments',
  'Legrand': 'Lavanya Switchgear',
  'Somany': 'Sonal Tiles',
  'Wonder': 'Vismay Cement',
  'Atul': 'Anant Organics',
  'Polystar Cables': 'Palash Cables',
  'Polystar': 'Palash',
  'Palash Cables Cables': 'Palash Cables',
  'Uniflex': 'Unnati Flexibles',
  'Packwell': 'Prakhar Packaging',
};

// Longest first, so "L&T Valves" is replaced before "L&T".
const ORDERED = Object.entries(BRANDS).sort((a, b) => b[0].length - a[0].length);
const swap = (text) => {
  if (typeof text !== 'string' || !text) return text;
  let out = text;
  for (const [from, to] of ORDERED) {
    out = out.split(from).join(to);
  }
  return out;
};

const rows = await db.inventoryItem.findMany({
  where: { id: { startsWith: 'seed-' } },
  select: { id: true, brand: true, title: true, productName: true, description: true },
});

let touched = 0;
for (const row of rows) {
  const next = {
    brand: swap(row.brand),
    title: swap(row.title),
    productName: swap(row.productName),
    description: swap(row.description),
  };
  const changed = Object.keys(next).some((key) => next[key] !== row[key]);
  if (!changed) continue;
  touched += 1;
  if (APPLY) {
    await db.inventoryItem.update({ where: { id: row.id }, data: next });
  }
}

console.log(`${APPLY ? 'updated' : 'would update'} ${touched} of ${rows.length} seeded listings`);

if (APPLY) {
  const real = await db.$queryRawUnsafe(
    `SELECT COUNT(*)::int AS n FROM "InventoryItem"
     WHERE id LIKE 'seed-%' AND (
       brand = ANY($1::text[]) OR title ~* $2 OR "productName" ~* $2 OR description ~* $2
     )`,
    Object.keys(BRANDS),
    Object.keys(BRANDS).map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  );
  console.log(`seeded listings still naming a real brand: ${real[0].n}`);
} else {
  console.log('dry run - pass --apply to write');
}

await db.$disconnect();
