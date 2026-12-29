import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, uniqueEmail } from './helpers.mjs';
import { disconnectDatabase } from '../src/config/db.js';

// Rate limiting is checked in its own file: exhausting the sign-in budget would break every
// later test that registers or logs in from the same address.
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

test('sign-in attempts are rate limited', async () => {
  const email = uniqueEmail('ratelimit');
  const statuses = [];

  for (let i = 0; i < 14; i += 1) {
    const res = await api('POST', '/auth/login', { body: { email, password: 'wrong-password' } });
    statuses.push(res.status);
  }

  assert.ok(statuses.includes(429), `expected a 429 in the tail of ${statuses.join(',')}`);
  assert.equal(statuses[0], 401);
});
