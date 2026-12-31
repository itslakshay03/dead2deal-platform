/**
 * Adds Order.buyerGstin. Idempotent: safe to run against a database that already has it.
 * Run: DATABASE_URL=... node server/scripts/apply-order-buyer-gstin.mjs
 */
import { db } from '../src/config/db.js';
await db.$executeRawUnsafe(`ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "buyerGstin" TEXT`);
const cols = await db.$queryRawUnsafe(`SELECT column_name FROM information_schema.columns WHERE table_name = 'Order' AND column_name = 'buyerGstin'`);
console.log('buyerGstin column present:', cols.length === 1);
await db.$disconnect();
