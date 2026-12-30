#!/usr/bin/env node
/**
 * Takes a database backup with pg_dump and prunes old ones.
 *
 * What this is: a backup that runs when you run it, and fails loudly when it cannot. What it is
 * not: a schedule. Nothing in this repository can promise a backup every night, because the
 * schedule belongs to whatever runs the process (cron on the host, a platform job, or a managed
 * database's own automated backups). docs/operations.md says what the host must set up.
 *
 * Usage:
 *   DATABASE_URL=postgresql://... node server/scripts/backup-db.mjs
 *   BACKUP_DIR=/var/backups/dead2deal BACKUP_KEEP=14 node server/scripts/backup-db.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, readdir, stat, unlink } from 'node:fs/promises';
import path from 'node:path';

const dir = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups');
const keep = Number(process.env.BACKUP_KEEP || 7);
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('BACKUP FAILED: DATABASE_URL is not set, so there is nothing to dump.');
  process.exit(2);
}

/**
 * Prisma accepts query parameters pg_dump has never heard of ("?schema=public"), and pg_dump
 * refuses the whole URI because of them. Keep only the parameters libpq understands.
 */
const LIBPQ_PARAMS = new Set([
  'sslmode', 'sslrootcert', 'sslcert', 'sslkey', 'connect_timeout', 'application_name',
  'options', 'target_session_attrs', 'keepalives', 'keepalives_idle', 'channel_binding',
]);
function libpqUrl(raw) {
  try {
    const url = new URL(raw);
    for (const key of [...url.searchParams.keys()]) {
      if (!LIBPQ_PARAMS.has(key)) url.searchParams.delete(key);
    }
    return url.toString();
  } catch {
    return raw; // Not a URL (a key=value conninfo string); pass it through untouched.
  }
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
const file = path.join(dir, `dead2deal_${stamp}.dump`);

await mkdir(dir, { recursive: true });

// pg_dump must be the same major version as the server or it refuses to run, so the binary is
// configurable: a host may ship it somewhere else than PATH, or the platform may provide it.
const pgDump = process.env.PG_DUMP || 'pg_dump';

const startedAt = Date.now();
const child = spawn(pgDump, ['--format=custom', '--no-owner', '--file', file, libpqUrl(databaseUrl)], {
  stdio: ['ignore', 'inherit', 'inherit'],
});

const code = await new Promise((resolve) => {
  child.on('error', (err) => {
    console.error(`BACKUP FAILED: could not run ${pgDump} (${err.message}). Install the postgres client tools or run this where they exist.`);
    resolve(127);
  });
  child.on('close', resolve);
});

if (code !== 0) {
  // A half-written dump is worse than none: it looks like a backup until you restore from it.
  await unlink(file).catch(() => null);
  console.error(`BACKUP FAILED: pg_dump exited ${code}. No backup was written.`);
  process.exit(code || 1);
}

const { size } = await stat(file);
if (!size) {
  console.error(`BACKUP FAILED: ${file} is empty.`);
  process.exit(1);
}

console.log(`Backup written: ${file} (${(size / 1024 / 1024).toFixed(1)} MB, ${Math.round((Date.now() - startedAt) / 1000)}s)`);

// Retention: keep the newest N dumps and delete the rest.
const files = (await readdir(dir)).filter((f) => f.startsWith('dead2deal_') && f.endsWith('.dump')).sort().reverse();
const stale = files.slice(keep);
for (const name of stale) {
  await unlink(path.join(dir, name));
}
console.log(`Retention: kept ${Math.min(files.length, keep)} of ${files.length}, removed ${stale.length} older dump(s).`);
