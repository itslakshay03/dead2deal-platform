#!/usr/bin/env node
/**
 * Applies the order price-breakdown migration to whatever database DATABASE_URL points at.
 *
 * The host runs `prisma migrate deploy` on every deploy, so this exists for the case where that
 * has not happened yet and someone needs the columns in place without a full migrate run. It is
 * idempotent: ADD COLUMN IF NOT EXISTS, so running it twice changes nothing.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { db } from '../src/config/db.js';

const here = dirname(fileURLToPath(import.meta.url));
const sqlPath = join(here, '../prisma/migrations/20261231173000_order_price_breakdown/migration.sql');
const sql = readFileSync(sqlPath, 'utf8');

const statements = sql
  .split(';')
  .map((s) => s.trim())
  .filter((s) => s && !s.startsWith('--'));

for (const statement of statements) {
  await db.$executeRawUnsafe(statement);
  console.log(`ok: ${statement.split('\n')[0].slice(0, 90)}`);
}
console.log(`applied ${statements.length} statement(s)`);
await db.$disconnect();
