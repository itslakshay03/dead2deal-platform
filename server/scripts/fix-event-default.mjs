import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
await db.$executeRawUnsafe(`ALTER TABLE "OrderStatusEvent" ALTER COLUMN "createdAt" SET DEFAULT (now() AT TIME ZONE 'utc')`);
const rows = await db.$queryRawUnsafe('SELECT "status", "createdAt" FROM "OrderStatusEvent" ORDER BY "createdAt" DESC LIMIT 3');
console.log('default set; newest rows:', JSON.stringify(rows));
await db.$disconnect();
