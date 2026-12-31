import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
await db.$executeRawUnsafe(`
  CREATE TABLE IF NOT EXISTS "PlatformSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT (now() AT TIME ZONE 'utc'),
    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("key")
  );`);
console.log('PlatformSetting table ready');
await db.$disconnect();
