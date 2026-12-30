import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
await db.$executeRawUnsafe(`
  CREATE TABLE IF NOT EXISTS "Review" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "side" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT (now() AT TIME ZONE 'utc'),
    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
  );`);
await db.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "Review_orderId_side_key" ON "Review"("orderId", "side");`);
await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Review_subjectId_idx" ON "Review"("subjectId");`);
await db.$executeRawUnsafe(`
  DO $$ BEGIN
    ALTER TABLE "Review" ADD CONSTRAINT "Review_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);
console.log('Review table ready');
await db.$disconnect();
