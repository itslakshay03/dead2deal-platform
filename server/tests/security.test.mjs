import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { startTestServer, makeApi, uniqueEmail } from './helpers.mjs';
import { prisma, disconnectDatabase } from '../src/config/db.js';
import { passwordResetService } from '../src/services/passwordResetService.js';

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runNode = (args, env = {}) =>
  spawnSync(process.execPath, args, {
    cwd: serverDir,
    env: { ...process.env, ...env },
    encoding: 'utf8',
    timeout: 30000,
  });

let ctx;
let api;

before(async () => {
  ctx = await startTestServer();
  api = makeApi(ctx.baseUrl);
});

after(async () => {
  await ctx.close();
  await disconnectDatabase();
});

test('the API refuses to boot with the JWT secret that was published in the repo', () => {
  const result = runNode(['--input-type=module', '-e', "await import('./src/config/env.js')"], {
    JWT_SECRET: 'dead2deal_dev_jwt_access_secret_super_secure_key_2026',
  });

  assert.equal(result.status, 1, 'boot must fail');
  assert.match(result.stderr, /published in the repository/i);
});

test('the API refuses to boot with no DATABASE_URL instead of falling back to memory', () => {
  const result = runNode(['--input-type=module', '-e', "await import('./src/config/env.js')"], {
    DATABASE_URL: '',
  });

  assert.equal(result.status, 1, 'boot must fail');
  assert.match(result.stderr, /DATABASE_URL is required/i);
});

test('the API refuses to boot with a short JWT secret', () => {
  const result = runNode(['--input-type=module', '-e', "await import('./src/config/env.js')"], {
    JWT_SECRET: 'too-short',
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /at least 32 characters/i);
});

test('health reports the real PostgreSQL connection', async () => {
  const health = await api('GET', '/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.database, 'postgresql');
});

test('CORS rejects an origin that is not on the allowlist', async () => {
  const blocked = await api('GET', '/health', { origin: 'https://evil.example' });
  assert.equal(blocked.status, 403, JSON.stringify(blocked.body));
});

test('CORS allows the configured client origin', async () => {
  const allowed = await api('GET', '/health', { origin: 'http://localhost:5173' });
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
});

test('password reset works end to end and invalidates old sessions', async () => {
  const email = uniqueEmail('reset');
  const register = await api('POST', '/auth/register', {
    body: { email, password: 'OldPass123!', name: 'Reset Tester', role: 'BUYER' },
  });
  assert.equal(register.status, 201);

  // Unknown address: same generic answer, no token written.
  const unknown = await api('POST', '/auth/forgot-password', { body: { email: uniqueEmail('nobody') } });
  assert.equal(unknown.status, 200);
  assert.match(unknown.body.message, /if that email is registered/i);

  // Known address: a reset token row is created.
  const known = await api('POST', '/auth/forgot-password', { body: { email } });
  assert.equal(known.status, 200);
  assert.equal(known.body.message, unknown.body.message, 'responses must not reveal whether the account exists');

  const user = await prisma.user.findUnique({ where: { email } });
  const tokens = await prisma.passwordResetToken.count({ where: { userId: user.id } });
  assert.equal(tokens, 1);

  // A garbage token is rejected.
  const bad = await api('POST', '/auth/reset-password', { body: { token: 'x'.repeat(43), password: 'NewPass123!' } });
  assert.equal(bad.status, 400);

  // A real token sets the password.
  const { token } = await passwordResetService.issue(user.id);
  const reset = await api('POST', '/auth/reset-password', { body: { token, password: 'NewPass123!' } });
  assert.equal(reset.status, 200, JSON.stringify(reset.body));

  // The refresh token from before the reset no longer works.
  const oldRefresh = await api('POST', '/auth/refresh', { body: { refreshToken: register.body.refreshToken } });
  assert.equal(oldRefresh.status, 401, 'old sessions must be revoked when the password changes');

  // New password works, old one does not.
  const newLogin = await api('POST', '/auth/login', { body: { email, password: 'NewPass123!' } });
  assert.equal(newLogin.status, 200);

  const oldLogin = await api('POST', '/auth/login', { body: { email, password: 'OldPass123!' } });
  assert.equal(oldLogin.status, 401);

  // The link cannot be replayed.
  const replay = await api('POST', '/auth/reset-password', { body: { token, password: 'Another123!' } });
  assert.equal(replay.status, 400);
});

test('admin user search returns matches instead of failing', async () => {
  const adminEmail = uniqueEmail('admin');
  await prisma.user.create({
    data: {
      email: adminEmail,
      passwordHash: await bcrypt.hash('AdminPass123!', 10),
      name: 'Ops Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  const login = await api('POST', '/auth/login', { body: { email: adminEmail, password: 'AdminPass123!', portal: 'admin' } });
  assert.equal(login.status, 200, JSON.stringify(login.body));

  const search = await api('GET', '/admin/users?search=example.test', { token: login.body.accessToken });
  assert.equal(search.status, 200, JSON.stringify(search.body));
  assert.ok(search.body.total >= 1, 'search should match the test accounts');

  // Search by this admin's own unique address. Searching the shared display name used to work
  // only while the database was nearly empty: once a few hundred test admins existed, the
  // newest one fell outside the first page of results.
  const uniquePart = adminEmail.split('@')[0];
  const byEmail = await api('GET', `/admin/users?search=${encodeURIComponent(uniquePart)}`, { token: login.body.accessToken });
  assert.equal(byEmail.status, 200);
  assert.ok(byEmail.body.items.some((u) => u.email === adminEmail), 'search must find the account by its address');
  assert.ok(byEmail.body.total >= 1);
});

test('the seed script refuses to run in production', () => {
  const result = runNode(['prisma/seed.js'], { NODE_ENV: 'production', SEED_ALLOW_DEMO: '' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Refusing to seed demo data in production/i);
});

test('create-admin refuses a weak password', () => {
  const result = runNode(['prisma/create-admin.js'], {
    ADMIN_EMAIL: uniqueEmail('weakadmin'),
    ADMIN_PASSWORD: 'admin123',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /at least 12 characters|known-weak/i);
});

test('public platform stats are counted from the database, not invented', async () => {
  const stats = await api('GET', '/stats');
  assert.equal(stats.status, 200, JSON.stringify(stats.body));

  const s = stats.body.stats;
  const dbActiveListings = await prisma.inventoryItem.count({ where: { status: 'ACTIVE' } });
  const dbVerified = await prisma.company.count({ where: { isVerified: true } });

  assert.equal(s.activeListings, dbActiveListings);
  assert.equal(s.verifiedBusinesses, dbVerified);
  assert.ok(typeof s.inventoryValueListed === 'number');
  // The old landing page hardcoded these; they must not come back as constants.
  assert.notEqual(s.verifiedBusinesses, 2500);
  assert.notEqual(s.cities, 200);
});

test('a seller can upload a product image and get a URL that really serves it', async () => {
  const email = uniqueEmail('imgseller');
  const register = await api('POST', '/auth/register', {
    body: { email, password: 'SellerPass123!', name: 'Image Seller', role: 'SELLER' },
  });
  assert.equal(register.status, 201);

  // Smallest valid PNG (1x1, transparent).
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  const form = new FormData();
  form.append('images', new Blob([png], { type: 'image/png' }), 'pixel.png');

  const res = await fetch(`${ctx.baseUrl}/assets/products/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${register.body.accessToken}` },
    body: form,
  });
  const body = await res.json();

  assert.equal(res.status, 201, JSON.stringify(body));
  assert.equal(body.uploadedAssets.length, 1);

  const url = body.uploadedAssets[0].secureUrl;
  assert.match(url, /^https?:\/\//);

  // The test server listens on an ephemeral port, so fetch the same path from there.
  const served = await fetch(new URL(new URL(url).pathname, ctx.baseUrl).toString());
  assert.equal(served.status, 200, 'the stored image must be fetchable at the URL we hand back');
  assert.ok((await served.arrayBuffer()).byteLength > 0);
});
