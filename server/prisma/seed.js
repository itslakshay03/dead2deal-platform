import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { DEMO_SELLERS, seedDemoCatalogue } from './demo-catalogue.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

/**
 * Demo data for local development and staging only.
 *
 * The GSTINs below are PLACEHOLDERS: they are structurally valid and pass the real GSTN
 * checksum, but they belong to no real business. Never treat them as verified identities.
 *
 * This script used to create an ADMIN account (admin@dead2deal.com / admin123) in whatever
 * database it ran against, which is how a live database ends up with a known password.
 * It now refuses to run in production, and admin accounts are created by
 * `node prisma/create-admin.js` with a password you choose.
 */

async function main() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction && process.env.SEED_ALLOW_DEMO !== 'true') {
    throw new Error(
      'Refusing to seed demo data in production. Set SEED_ALLOW_DEMO=true only for a throwaway demo environment. ' +
        'Use node prisma/create-admin.js to create the first admin account.'
    );
  }

  console.log('🌱 Starting Dead2Deal Database Seed (Idempotent)...');

  const sellerPasswordPlain = process.env.SEED_SELLER_PASSWORD || (isProduction ? null : 'seller123');
  const buyerPasswordPlain = process.env.SEED_BUYER_PASSWORD || (isProduction ? null : 'buyer123');

  if (!sellerPasswordPlain || !buyerPasswordPlain) {
    throw new Error('SEED_SELLER_PASSWORD and SEED_BUYER_PASSWORD are required when seeding a production environment.');
  }

  const sellerPassword = await bcrypt.hash(sellerPasswordPlain, 10);
  const buyerPassword = await bcrypt.hash(buyerPasswordPlain, 10);

  // 1. Seed Companies (Idempotent via unique IDs)
  const sellerCompany1 = await prisma.company.upsert({
    where: { id: 'seed-comp-seller-1' },
    update: {
      companyName: 'KSB Pumps & Surplus Industrial Ltd',
      gstin: '27AAACD0001A1ZU',
      city: 'Pune',
      state: 'Maharashtra',
      isVerified: true,
    },
    create: {
      id: 'seed-comp-seller-1',
      companyName: 'KSB Pumps & Surplus Industrial Ltd',
      gstin: '27AAACD0001A1ZU',
      city: 'Pune',
      state: 'Maharashtra',
      isVerified: true,
    },
  });

  const sellerCompany2 = await prisma.company.upsert({
    where: { id: 'seed-comp-seller-2' },
    update: {
      companyName: 'Tata Industrial Metals Ltd',
      gstin: '27AAACD0002A1ZT',
      city: 'Mumbai',
      state: 'Maharashtra',
      isVerified: true,
    },
    create: {
      id: 'seed-comp-seller-2',
      companyName: 'Tata Industrial Metals Ltd',
      gstin: '27AAACD0002A1ZT',
      city: 'Mumbai',
      state: 'Maharashtra',
      isVerified: true,
    },
  });

  const buyerCompany1 = await prisma.company.upsert({
    where: { id: 'seed-comp-buyer-1' },
    update: {
      companyName: 'BuildRight Construction & Engineering',
      gstin: '29AAACD0003A1ZO',
      city: 'Bengaluru',
      state: 'Karnataka',
      isVerified: true,
    },
    create: {
      id: 'seed-comp-buyer-1',
      companyName: 'BuildRight Construction & Engineering',
      gstin: '29AAACD0003A1ZO',
      city: 'Bengaluru',
      state: 'Karnataka',
      isVerified: true,
    },
  });

  const buyerCompany2 = await prisma.company.upsert({
    where: { id: 'seed-comp-buyer-2' },
    update: {
      companyName: 'InfraProjects Apex Corp',
      gstin: '07AAACD0004A1ZT',
      city: 'Delhi',
      state: 'Delhi NCR',
      isVerified: true,
    },
    create: {
      id: 'seed-comp-buyer-2',
      companyName: 'InfraProjects Apex Corp',
      gstin: '07AAACD0004A1ZT',
      city: 'Delhi',
      state: 'Delhi NCR',
      isVerified: true,
    },
  });

  // 2. Seed Users (Idempotent via unique emails)
  const sellerUser1 = await prisma.user.upsert({
    where: { email: 'raj@ksbindia.com' },
    update: {
      passwordHash: sellerPassword,
      name: 'Rajesh Sharma',
      firstName: 'Rajesh',
      lastName: 'Sharma',
      phone: '+91 98765 43210',
      role: 'SELLER',
      status: 'ACTIVE',
      companyId: sellerCompany1.id,
    },
    create: {
      id: 'usr-seller-1',
      email: 'raj@ksbindia.com',
      passwordHash: sellerPassword,
      name: 'Rajesh Sharma',
      firstName: 'Rajesh',
      lastName: 'Sharma',
      phone: '+91 98765 43210',
      role: 'SELLER',
      status: 'ACTIVE',
      companyId: sellerCompany1.id,
    },
  });

  const sellerUser2 = await prisma.user.upsert({
    where: { email: 'anand@tatasteel.com' },
    update: {
      passwordHash: sellerPassword,
      name: 'Anand Tata',
      firstName: 'Anand',
      lastName: 'Tata',
      phone: '+91 98111 22334',
      role: 'SELLER',
      status: 'ACTIVE',
      companyId: sellerCompany2.id,
    },
    create: {
      id: 'usr-seller-2',
      email: 'anand@tatasteel.com',
      passwordHash: sellerPassword,
      name: 'Anand Tata',
      firstName: 'Anand',
      lastName: 'Tata',
      phone: '+91 98111 22334',
      role: 'SELLER',
      status: 'ACTIVE',
      companyId: sellerCompany2.id,
    },
  });

  const buyerUser1 = await prisma.user.upsert({
    where: { email: 'priya@buildright.in' },
    update: {
      passwordHash: buyerPassword,
      name: 'Priya Patel',
      firstName: 'Priya',
      lastName: 'Patel',
      phone: '+91 91234 56780',
      role: 'BUYER',
      status: 'ACTIVE',
      companyId: buyerCompany1.id,
    },
    create: {
      id: 'usr-buyer-1',
      email: 'priya@buildright.in',
      passwordHash: buyerPassword,
      name: 'Priya Patel',
      firstName: 'Priya',
      lastName: 'Patel',
      phone: '+91 91234 56780',
      role: 'BUYER',
      status: 'ACTIVE',
      companyId: buyerCompany1.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'vikram@infraprojects.in' },
    update: {
      passwordHash: buyerPassword,
      name: 'Vikram Verma',
      firstName: 'Vikram',
      lastName: 'Verma',
      phone: '+91 91999 88877',
      role: 'BUYER',
      status: 'ACTIVE',
      companyId: buyerCompany2.id,
    },
    create: {
      id: 'usr-buyer-2',
      email: 'vikram@infraprojects.in',
      passwordHash: buyerPassword,
      name: 'Vikram Verma',
      firstName: 'Vikram',
      lastName: 'Verma',
      phone: '+91 91999 88877',
      role: 'BUYER',
      status: 'ACTIVE',
      companyId: buyerCompany2.id,
    },
  });

  // 3. Seed Inventory Items (Standard Conditions: NEW_UNUSED, OPEN_BOX, USED, REFURBISHED)
  const item1 = await prisma.inventoryItem.upsert({
    where: { id: 'seed-inv-item-1' },
    update: { images: [] },
    create: {
      id: 'seed-inv-item-1',
      sellerId: sellerUser1.id,
      companyId: sellerCompany1.id,
      title: 'KSB Etanorm Industrial Water Pump (Surplus)',
      productName: 'KSB Etanorm Industrial Water Pump (Surplus)',
      sku: 'SKU-PUMP-101',
      category: 'Industrial Machinery',
      description: 'Brand new surplus KSB Etanorm series industrial centrifugal pump, factory crated with motor assembly.',
      quantity: 50,
      unitPrice: 125000,
      originalPrice: 165000,
      listingPrice: 125000,
      minPrice: 110000,
      unit: 'Units',
      moq: 10,
      condition: 'NEW_UNUSED',
      status: 'ACTIVE',
      warehouseLocation: 'Warehouse Block B, MIDC Bhosari',
      locationCity: 'Pune',
      locationState: 'Maharashtra',
      brand: 'KSB',
      model: 'Etanorm-15kW',
      images: [],
      intelligence: {
        demand: 'High',
        deadStockRisk: 'Low',
        recoveryOpportunity: 'High',
        recoveryStrategy: 'Split lot or negotiate bulk discount with regional distributors.',
      },
    },
  });

  const item2 = await prisma.inventoryItem.upsert({
    where: { id: 'seed-inv-item-2' },
    update: { images: [] },
    create: {
      id: 'seed-inv-item-2',
      sellerId: sellerUser1.id,
      companyId: sellerCompany1.id,
      title: 'Stainless Steel Flanged Ball Valve 4-Inch 150# ANSI',
      productName: 'Stainless Steel Flanged Ball Valve 4-Inch 150# ANSI',
      sku: 'SKU-VALV-303',
      category: 'Industrial Machinery',
      description: 'Open-box inspection batch of 316 stainless steel ball valves with Teflon seats. Hydro-tested.',
      quantity: 45,
      unitPrice: 6800,
      originalPrice: 12000,
      listingPrice: 6800,
      minPrice: 5500,
      unit: 'Pieces',
      moq: 5,
      condition: 'OPEN_BOX',
      status: 'ACTIVE',
      warehouseLocation: 'Ahmedabad Logistics Yard',
      locationCity: 'Ahmedabad',
      locationState: 'Gujarat',
      brand: 'L&T Valves',
      model: 'SS316-4IN',
      images: [],
      intelligence: {
        demand: 'Medium',
        deadStockRisk: 'Medium',
        recoveryOpportunity: 'Medium',
        recoveryStrategy: 'Target chemical and petrochemical contractors.',
      },
    },
  });

  // 4. Seed RFQ & Offers
  const rfq1 = await prisma.rFQ.upsert({
    where: { id: 'seed-rfq-1' },
    update: {},
    create: {
      id: 'seed-rfq-1',
      buyerId: buyerUser1.id,
      sellerId: sellerUser1.id,
      inventoryItemId: item1.id,
      quantity: 20,
      requestedPrice: 115000,
      status: 'NEGOTIATING',
      message: 'Need 20 units for commercial project in Bengaluru. Looking for prompt delivery.',
    },
  });

  const offer1 = await prisma.offer.upsert({
    where: { id: 'seed-offer-1' },
    update: {},
    create: {
      id: 'seed-offer-1',
      rfqId: rfq1.id,
      senderId: sellerUser1.id,
      amount: 118000,
      quantity: 20,
      message: 'We can supply 20 units at ₹1,18,000/unit with immediate dispatch.',
      status: 'SUBMITTED',
      actor: 'seller',
    },
  });

  // 5. Seed Notification
  await prisma.notification.upsert({
    where: { id: 'seed-notif-1' },
    update: {},
    create: {
      id: 'seed-notif-1',
      userId: buyerUser1.id,
      type: 'OFFER_RECEIVED',
      title: 'Counter-Offer Received',
      message: 'Seller offered ₹1,18,000/unit for KSB Etanorm pump lot.',
      isRead: false,
    },
  });

  const demoLots = await seedDemoCatalogue(prisma, sellerPassword);
  const activeLots = await prisma.inventoryItem.count({ where: { status: 'ACTIVE' } });

  console.log('✅ Database seeded successfully (Idempotent):');
  console.log(`   - Seller: ${sellerUser1.email}`);
  console.log(`   - Buyer:  ${buyerUser1.email}`);
  if (!isProduction) {
    console.log(`   - Demo passwords: seller=${sellerPasswordPlain} buyer=${buyerPasswordPlain}`);
  }
  console.log(`   - Demo catalogue: ${demoLots} lots written across ${DEMO_SELLERS.length} sellers`);
  console.log(`   - Active listings now: ${activeLots}`);
  console.log('   - No admin account is created. Use: node prisma/create-admin.js');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
