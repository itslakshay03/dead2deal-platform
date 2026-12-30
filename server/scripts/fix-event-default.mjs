import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
await db.$executeRawUnsafe(`ALTER TABLE "OrderStatusEvent" ALTER COLUMN "createdAt" SET DEFAULT (now() AT TIME ZONE 'utc')`);
const rows = await db.$queryRawUnsafe('SELECT "status", "createdAt" FROM "OrderStatusEvent" ORDER BY "createdAt" DESC LIMIT 3');
console.log('default set; newest rows:', JSON.stringify(rows));
await db.$disconnect();
