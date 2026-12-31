import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { db } from './src/config/db.js';
const now = `(now() AT TIME ZONE 'utc')`;
const email = 'probe-seller-dispute@example.test';
const pass = 'ProbeSeller123';
await db.$executeRawUnsafe(`DELETE FROM "Dispute" WHERE "reason" LIKE 'probe %'`).catch(()=>{});
await db.$executeRawUnsafe(`DELETE FROM "Order" WHERE "id" LIKE 'probe-order-%'`).catch(()=>{});
await db.$executeRawUnsafe(`DELETE FROM "User" WHERE "email" = $1`, email).catch(()=>{});
const buyer = await db.$queryRawUnsafe(`SELECT "id" FROM "User" WHERE "email"='probe-buyer-accept@example.test' LIMIT 1`);
const item = await db.$queryRawUnsafe(`SELECT "id","sellerId" FROM "InventoryItem" WHERE "title" LIKE 'probe %' LIMIT 1`);
const sellerId = randomUUID();
await db.$executeRawUnsafe(
  `INSERT INTO "User" ("id","email","passwordHash","name","role","emailVerifiedAt","createdAt","updatedAt")
   VALUES ($1,$2,$3,'Probe Dispute Seller','SELLER',${now},${now},${now})`, sellerId, email, await bcrypt.hash(pass, 10));
const orderId = 'probe-order-' + randomUUID().slice(0, 12);
await db.$executeRawUnsafe(
  `INSERT INTO "Order" ("id","buyerId","sellerId","inventoryItemId","quantity","totalAmount","status","escrowStatus","shippingAddress","invoiceNumber","createdAt","updatedAt")
   VALUES ($1,$2,$3,$4,5,2500,'PROCESSING','ESCROW_PENDING','Plot 12, Sector 63, Noida','D2D/2026-27/9001',${now},${now})`,
  orderId, buyer[0].id, sellerId, item[0].id);
await db.$executeRawUnsafe(
  `INSERT INTO "Dispute" ("id","orderId","raisedById","againstId","reason","description","status","createdAt","updatedAt")
   VALUES ($1,$2,$3,$4,'probe seller visibility dispute','probe row','OPEN',${now},${now})`,
  randomUUID(), orderId, buyer[0].id, sellerId);
console.log('PROBE ' + JSON.stringify({ email, pass, orderId }));
process.exit(0);
