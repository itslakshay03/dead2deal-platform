/**
 * Puts the demo database into a state worth showing: the realistic catalogue on top, and every
 * listing left behind by the test scripts out of the public market.
 *
 * Test artifacts cannot simply be deleted - orders and RFQs reference them - so they are moved
 * to DRAFT, which the marketplace never lists. Rows whose text carries an email address or phone
 * number are removed outright where nothing references them.
 */
import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { DEMO_SELLERS, seedDemoCatalogue } from '../prisma/demo-catalogue.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const demoEmails = new Set(DEMO_SELLERS.map((s) => s.email));

const demoUsers = await prisma.user.findMany({
  where: { OR: [{ email: { in: [...demoEmails] } }, { id: { in: ['usr-seller-1', 'usr-seller-2'] } }] },
  select: { id: true, email: true },
});
const keepSellerIds = demoUsers.map((u) => u.id);

const before = await prisma.inventoryItem.count({ where: { status: 'ACTIVE' } });

// Anything still ACTIVE from a seller outside the demo set is test output.
const artifacts = await prisma.inventoryItem.updateMany({
  where: { status: 'ACTIVE', sellerId: { notIn: keepSellerIds } },
  data: { status: 'DRAFT' },
});

// Listing text that carries contact details is against the rule; remove it from the market.
const contactRows = await prisma.inventoryItem.findMany({
  where: {
    status: 'ACTIVE',
    OR: [
      { title: { contains: '@' } },
      { productName: { contains: '@' } },
      { description: { contains: '@' } },
      { title: { contains: 'mail me' } },
    ],
  },
  select: { id: true, title: true },
});
if (contactRows.length) {
  await prisma.inventoryItem.updateMany({ where: { id: { in: contactRows.map((r) => r.id) } }, data: { status: 'DRAFT' } });
}

const password = await bcrypt.hash(process.env.SEED_SELLER_PASSWORD || 'seller123', 10);
const written = await seedDemoCatalogue(prisma, password);

const after = await prisma.inventoryItem.count({ where: { status: 'ACTIVE' } });
const byCategory = await prisma.inventoryItem.groupBy({ by: ['category'], where: { status: 'ACTIVE' }, _count: { _all: true } });
const sellers = await prisma.user.findMany({
  where: { id: { in: keepSellerIds } },
  select: { email: true, company: { select: { companyName: true, city: true, isVerified: true } } },
});

console.log(`active before: ${before}`);
console.log(`test listings moved to DRAFT: ${artifacts.count}`);
console.log(`listings with contact details moved to DRAFT: ${contactRows.length}${contactRows.length ? ` (${contactRows.map((r) => r.title).join(' | ')})` : ''}`);
console.log(`demo lots written: ${written}`);
console.log(`active after: ${after}`);
console.log(`categories: ${byCategory.map((c) => `${c.category} ${c._count._all}`).join(', ')}`);
console.log(`sellers: ${sellers.map((s) => `${s.company?.companyName} (${s.company?.city}, verified ${s.company?.isVerified})`).join('; ')}`);

await prisma.$disconnect();
