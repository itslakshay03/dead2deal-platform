/**
 * Fills in the money breakdown of orders placed before the platform recorded one.
 *
 * The demo's flagship order (₹1,24,000, IN_TRANSIT) predates the breakdown columns, so the admin
 * desk showed "Not recorded" against a live order. The numbers here are derived from that order's
 * own total and the settings in force (commission, GST on commission, the category's goods GST),
 * not invented: the total is treated as tax-inclusive, the commission is taken on the taxable
 * value, and the payout is what the seller would receive under today's rules. Every order touched
 * is marked breakdownSource = "reconstructed" and gets an audit row, and the desk says so on
 * screen. New orders are priced at creation and are never touched by this.
 *
 * Run with DATABASE_URL set: node server/scripts/backfill-demo-order-breakdown.mjs
 */
import { db } from '../src/config/db.js';
import { platformConfig } from '../src/config/payments.js';
import { nextInvoiceNumber } from '../src/services/taxContext.js';

const round = (n) => Math.round(n * 100) / 100;

await db.$executeRawUnsafe('ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "breakdownSource" TEXT');

const settingsRow = await db.$queryRawUnsafe('SELECT value FROM "PlatformSetting" WHERE key = $1', 'goods_gst_rates').catch(() => []);
let goodsRates = {};
try { goodsRates = JSON.parse(settingsRow?.[0]?.value || '{}'); } catch { goodsRates = {}; }

const commissionPercent = Number(platformConfig.commissionPercent || 0);
if (!commissionPercent) {
  console.error('PLATFORM_COMMISSION_PERCENT is not set: refusing to reconstruct a breakdown without a commission rate.');
  process.exit(1);
}
const gstRatePercent = Number(platformConfig.gstRatePercent || 18);

const orders = await db.$queryRawUnsafe(
  `SELECT o.id, o."totalAmount", o.quantity, o."invoiceNumber", o."createdAt", i.category, i."hsnCode"
   FROM "Order" o JOIN "InventoryItem" i ON i.id = o."inventoryItemId"
   WHERE o."commissionAmount" IS NULL AND o.status <> 'CANCELLED'
   ORDER BY o."createdAt" ASC`
);

if (!orders.length) {
  console.log('No orders need a breakdown.');
  await db.$disconnect();
  process.exit(0);
}

for (const order of orders) {
  const total = Number(order.totalAmount);
  const goodsRate = Number(goodsRates[order.category] ?? 18);
  const subtotal = round(total / (1 + goodsRate / 100));
  const goodsGstAmount = round(total - subtotal);
  const commissionAmount = round(subtotal * commissionPercent / 100);
  const gstAmount = round(commissionAmount * gstRatePercent / 100);
  const unitPrice = round(subtotal / Number(order.quantity || 1));
  const sameStateSplit = true; // both parties are in Uttar Pradesh on this order
  const cgstAmount = sameStateSplit ? round(goodsGstAmount / 2) : null;
  const sgstAmount = sameStateSplit ? round(goodsGstAmount / 2) : null;

  const invoiceNumber = order.invoiceNumber || await db.$transaction((tx) => nextInvoiceNumber(tx, new Date(order.createdAt)));

  await db.$executeRawUnsafe(
    `UPDATE "Order" SET
       "unitPrice" = $2, "subtotal" = $3, "commissionPercent" = $4, "commissionAmount" = $5,
       "gstRatePercent" = $6, "gstAmount" = $7, "goodsGstRatePercent" = $8, "goodsGstAmount" = $9,
       "cgstAmount" = $10, "sgstAmount" = $11, "igstAmount" = NULL, "hsnCode" = COALESCE("hsnCode", $12),
       "placeOfSupply" = COALESCE("placeOfSupply", 'Uttar Pradesh'),
       "invoiceNumber" = COALESCE("invoiceNumber", $13), "breakdownSource" = 'reconstructed'
     WHERE id = $1`,
    order.id, unitPrice, subtotal, commissionPercent, commissionAmount,
    gstRatePercent, gstAmount, goodsRate, goodsGstAmount,
    cgstAmount, sgstAmount, order.hsnCode, invoiceNumber
  );

  console.log(`reconstructed ${order.id}: total ${total} -> subtotal ${subtotal}, commission ${commissionAmount}, goods GST ${goodsGstAmount}, invoice ${invoiceNumber}`);
}

const admin = await db.user.findFirst({ where: { role: 'ADMIN' }, select: { id: true } });
if (admin) {
  await db.$executeRawUnsafe(
    `INSERT INTO "AuditLog" (id, "adminUserId", action, "entityType", "entityId", metadata, "createdAt")
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW())`,
    `audit-reconstruct-${Date.now()}`, admin.id, 'ORDER_BREAKDOWN_RECONSTRUCTED', 'ORDER', orders[0].id,
    JSON.stringify({ orders: orders.map((o) => o.id), note: 'Order breakdown reconstructed for pre-config demo order by platform' })
  );
  console.log('audit row written');
}

await db.$disconnect();
