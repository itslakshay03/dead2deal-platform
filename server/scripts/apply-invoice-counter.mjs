import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
await db.$executeRawUnsafe(`
  CREATE TABLE IF NOT EXISTS "InvoiceCounter" (
    "period" TEXT NOT NULL,
    "last" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "InvoiceCounter_pkey" PRIMARY KEY ("period")
  );`);
console.log('InvoiceCounter table ready');
await db.$disconnect();
