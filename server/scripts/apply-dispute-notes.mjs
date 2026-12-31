#!/usr/bin/env node
/**
 * Applies the DisputeNote migration by hand, for a host whose deploy does not run migrations.
 *
 * Idempotent: every statement is guarded, so running it twice is safe. The deploy path runs
 * `prisma migrate deploy`; this exists for the case where that cannot be run.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from '../src/config/db.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(
  path.join(here, '..', 'prisma', 'migrations', '20261231190000_dispute_notes', 'migration.sql'),
  'utf8'
);

const before = await db.$queryRaw`SELECT to_regclass('"DisputeNote"') AS table`;
await db.$executeRawUnsafe(sql);
const after = await db.$queryRaw`SELECT to_regclass('"DisputeNote"') AS table`;
console.log('DisputeNote table:', before[0]?.table ? 'existed' : 'created', '->', after[0]?.table ? 'present' : 'missing');
await db.$disconnect();
