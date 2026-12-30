import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
await db.$executeRawUnsafe(`
  CREATE TABLE IF NOT EXISTS "Dispute" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "raisedById" TEXT NOT NULL,
    "againstId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "outcome" TEXT,
    "resolvedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT (now() AT TIME ZONE 'utc'),
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT (now() AT TIME ZONE 'utc'),
    CONSTRAINT "Dispute_pkey" PRIMARY KEY ("id")
  );`);
await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Dispute_orderId_idx" ON "Dispute"("orderId");`);
await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Dispute_status_idx" ON "Dispute"("status");`);
await db.$executeRawUnsafe(`
  DO $$ BEGIN
    ALTER TABLE "Dispute" ADD CONSTRAINT "Dispute_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);
console.log('Dispute table ready');
await db.$disconnect();
