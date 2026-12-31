/**
 * Remove notifications whose subject no longer exists.
 *
 * A notification stores its subject as text, so when a probe RFQ or order is deleted the
 * notification stays behind and the desk counts rows that point at nothing. This reads the live
 * RFQs and orders, works out which notifications still have a subject, and deletes the rest.
 * It also fixes money in the copy: "₹118000/unit" becomes the same two-decimal figure the rest
 * of the platform shows.
 *
 * Usage: DATABASE_URL=... node server/scripts/purge-orphan-notifications.mjs [--dry-run]
 */
import { db } from '../src/config/db.js';

const dryRun = process.argv.includes('--dry-run');

const money = (value) => `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const rfqs = await db.$queryRawUnsafe(`
  SELECT r.id, r."sellerId", r.quantity, i.title, i."productName"
  FROM "RFQ" r LEFT JOIN "InventoryItem" i ON i.id = r."inventoryItemId"
`);
// Matched on the seller and the product, not the quantity: a buyer can raise the same request
// twice with different quantities and both notifications still point at a real RFQ.
const rfqKeys = new Set(
  rfqs.map((r) => `${r.sellerId}|${r.title || r.productName || ''}`)
);

const orders = await db.$queryRawUnsafe(`SELECT id, "invoiceNumber" FROM "Order"`);
const orderTokens = new Set();
for (const o of orders) {
  if (o.invoiceNumber) orderTokens.add(o.invoiceNumber);
  orderTokens.add(`#${String(o.id).slice(0, 8)}`);
}

const notifications = await db.$queryRawUnsafe(`
  SELECT id, type, title, message, "userId" FROM "Notification" ORDER BY "createdAt" ASC
`);

const toDelete = [];
const toFix = [];

for (const n of notifications) {
  if (n.type === 'RFQ_RECEIVED') {
    const m = /for \d+ units of "(.*)"\./.exec(n.message || '');
    if (!m) continue;
    if (!rfqKeys.has(`${n.userId}|${m[1]}`)) toDelete.push(n);
  } else if (n.type === 'ORDER_RECEIVED' || n.type === 'ORDER_STATUS') {
    const text = `${n.title || ''} ${n.message || ''}`;
    const alive = [...orderTokens].some((token) => text.includes(token));
    if (!alive) toDelete.push(n);
  }
  const tidy = (text) => String(text || '')
    .replace(/₹(\d[\d,]*)\/unit/g, (_, amount) => `${money(String(amount).replace(/,/g, ''))} per unit`);
  const fixedTitle = tidy(n.title);
  const fixedMessage = tidy(n.message);
  if (fixedTitle !== (n.title || '') || fixedMessage !== (n.message || '')) {
    toFix.push({ id: n.id, title: fixedTitle, message: fixedMessage });
  }
}

console.log(`notifications: ${notifications.length}, orphaned: ${toDelete.length}, copy fixes: ${toFix.length}`);
for (const n of toDelete) console.log(`  orphan ${n.id} ${n.type} "${(n.message || '').slice(0, 70)}"`);

if (!dryRun) {
  for (const n of toDelete) {
    await db.$executeRawUnsafe(`DELETE FROM "Notification" WHERE id = $1`, n.id);
  }
  for (const f of toFix) {
    await db.$executeRawUnsafe(`UPDATE "Notification" SET title = $1, message = $2 WHERE id = $3`, f.title, f.message, f.id);
  }
  console.log('deleted', toDelete.length, 'and fixed', toFix.length);
} else {
  console.log('dry run: nothing written');
}

await db.$disconnect();
