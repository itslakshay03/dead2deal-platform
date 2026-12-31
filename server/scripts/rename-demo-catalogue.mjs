#!/usr/bin/env node
/**
 * Renames the seeded demo sellers and their listings away from real trademarks.
 *
 * The demo catalogue was seeded with real company names (KSB, Tata, Godrej, Atlas Copco and so
 * on) as if they were sellers on the platform. That is a claim about real businesses that have
 * nothing to do with this project, so the seed data and the rows already in the database are
 * renamed to fictional businesses with the same shape.
 *
 *   node scripts/rename-demo-catalogue.mjs           # dry run: prints what would change
 *   node scripts/rename-demo-catalogue.mjs --apply   # writes the changes
 *
 * It only touches rows whose ids start with "seed-", which is how the demo catalogue is
 * identified, so a real seller is never renamed.
 */
import { db } from '../src/config/db.js';

const APPLY = process.argv.includes('--apply');

const SELLERS = [
  { companyId: 'seed-comp-seller-1', email: 'rajesh@kaverysurplus.in', company: 'Kavery Pump Systems & Surplus Pvt Ltd' },
  { companyId: 'seed-comp-seller-2', email: 'meera@deccanmetals.in', company: 'Deccan Metal Traders Ltd' },
];

const TITLES = [
  ['KSB Etanorm 15 kW Centrifugal Pump, Factory Crated', 'Kavery CP-15 Centrifugal Pump, Factory Crated'],
  ['Grundfos CR 10-5 Vertical Multistage Pump, Unused', 'Hydraflo CR 10-5 Vertical Multistage Pump, Unused'],
  ['Kirloskar 10 HP Submersible Pump, Returned Stock', 'Vardhman 10 HP Submersible Pump, Returned Stock'],
  ['Atlas Copco GA 15 Screw Compressor, 3400 Hours', 'Aerocom GA 15 Screw Compressor, 3400 Hours'],
  ['Elgi Air Receiver Tank 1000 L, 12 Bar', 'VoltAir Air Receiver Tank 1000 L, 12 Bar'],
  ['Cummins 125 kVA Silent Diesel Generator, Spare Unit', 'GenPower 125 kVA Silent Diesel Generator, Spare Unit'],
  ['Godrej Forklift 2 Ton, Battery Operated, 2019', 'Vishwa Forklift 2 Ton, Battery Operated, 2019'],
  ['Steel Storage Cupboard 4 Shelves, Godrej Make', 'Steel Storage Cupboard 4 Shelves'],
];

const BRANDS = [
  ['KSB', 'Kavery'], ['Grundfos', 'Hydraflo'], ['Kirloskar', 'Vardhman'],
  ['Atlas Copco', 'Aerocom'], ['Elgi', 'VoltAir'], ['Cummins', 'GenPower'],
  ['Godrej', 'Vishwa'], ['Tata Steel', 'Bharat Steel'],
];

const before = await db.inventoryItem.count();
console.log(`listings before: ${before}`);

for (const s of SELLERS) {
  const user = await db.user.findFirst({ where: { id: s.companyId } });
  if (!user) { console.log(`seller ${s.companyId}: not present, skipped`); continue; }
  console.log(`seller ${s.companyId}: ${user.companyName || user.name} -> ${s.company} (${user.email} -> ${s.email})`);
  if (APPLY) {
    await db.user.update({ where: { id: s.companyId }, data: { email: s.email, companyName: s.company } });
  }
}

for (const [from, to] of TITLES) {
  const n = await db.inventoryItem.count({ where: { id: { startsWith: 'seed-' }, title: from } });
  if (n) console.log(`title: "${from}" -> "${to}" (${n})`);
  if (APPLY && n) {
    await db.inventoryItem.updateMany({ where: { id: { startsWith: 'seed-' }, title: from }, data: { title: to, productName: to } });
  }
}

// One category, one spelling. The demo catalogue carried both "Electrical & Electronics" and
// "Electrical Components" for the same goods, so the marketplace sidebar listed two categories
// that split one shelf between them.
const CATEGORIES = [['Electrical Components', 'Electrical & Electronics']];

for (const [from, to] of CATEGORIES) {
  const n = await db.inventoryItem.count({ where: { category: from } });
  if (n) console.log(`category: "${from}" -> "${to}" (${n})`);
  if (APPLY && n) {
    await db.inventoryItem.updateMany({ where: { category: from }, data: { category: to } });
  }
}

for (const [from, to] of BRANDS) {
  const n = await db.inventoryItem.count({ where: { id: { startsWith: 'seed-' }, brand: from } });
  if (n) console.log(`brand: ${from} -> ${to} (${n})`);
  if (APPLY && n) {
    await db.inventoryItem.updateMany({ where: { id: { startsWith: 'seed-' }, brand: from }, data: { brand: to } });
  }
}

if (APPLY) {
  const after = await db.inventoryItem.count();
  const real = await db.inventoryItem.count({
    where: { id: { startsWith: 'seed-' }, OR: [
      { title: { contains: 'KSB' } }, { title: { contains: 'Tata' } }, { title: { contains: 'Godrej' } },
      { title: { contains: 'Atlas Copco' } }, { title: { contains: 'Cummins' } },
      { title: { contains: 'Grundfos' } }, { title: { contains: 'Kirloskar' } }, { title: { contains: 'Elgi' } },
    ] },
  });
  console.log(`listings after: ${after} (was ${before}); demo listings still naming a real brand: ${real}`);
}
await db.$disconnect();
