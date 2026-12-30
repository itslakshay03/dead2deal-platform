import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
await db.$executeRawUnsafe(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMP(3)`);
console.log('User.emailVerifiedAt ready');
await db.$disconnect();
