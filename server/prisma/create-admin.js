/**
 * Creates (or updates) a single ADMIN account.
 *
 * Usage:
 *   ADMIN_EMAIL=ops@dead2deal.com ADMIN_PASSWORD='<strong password>' node prisma/create-admin.js
 *
 * There is no default password: an admin account can only be created with one you supply.
 */
import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const WEAK_PASSWORDS = new Set(['admin123', 'admin', 'password', 'dead2deal', '12345678', 'changeme']);
const MIN_LENGTH = 12;

async function main() {
  const email = (process.env.ADMIN_EMAIL || process.argv[2] || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || process.argv[3] || '';
  const name = process.env.ADMIN_NAME || 'Platform Admin';

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error('Provide a valid admin email: ADMIN_EMAIL=ops@example.com node prisma/create-admin.js');
  }
  if (password.length < MIN_LENGTH) {
    throw new Error(`ADMIN_PASSWORD must be at least ${MIN_LENGTH} characters.`);
  }
  if (WEAK_PASSWORDS.has(password.toLowerCase())) {
    throw new Error('That password is on the known-weak list. Choose another one.');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: 'ADMIN', status: 'ACTIVE' },
    create: {
      email,
      passwordHash,
      name,
      firstName: name.split(' ')[0],
      lastName: name.split(' ').slice(1).join(' '),
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  console.log(`✅ Admin ready: ${user.email} (${user.id})`);
}

main()
  .catch((error) => {
    console.error('❌ Admin creation failed:', error.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
