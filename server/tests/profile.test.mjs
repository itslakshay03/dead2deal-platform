import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, uniqueEmail } from './helpers.mjs';
import { disconnectDatabase } from '../src/config/db.js';

/**
 * A person editing their own name and phone number.
 *
 * The profile screens used to show invented GSTINs, PANs and addresses and a Save button that
 * wrote nothing. This is the endpoint that Save now calls.
 */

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

async function signedInUser() {
  const email = uniqueEmail('profile');
  const register = await api('POST', '/auth/register', {
    body: { email, password: 'ProfilePass123!', name: 'Profile Person', role: 'BUYER' },
  });
  assert.equal(register.status, 201, JSON.stringify(register.body));
  return register.body.accessToken;
}

test('a signed-in person can change their name and phone', async () => {
  const token = await signedInUser();

  const updated = await api('PATCH', '/auth/me', {
    token,
    body: { name: 'Renamed Person', phone: '+919876500000' },
  });
  assert.equal(updated.status, 200, JSON.stringify(updated.body));
  assert.equal(updated.body.user.name, 'Renamed Person');
  assert.equal(updated.body.user.phone, '+919876500000');

  const me = await api('GET', '/auth/me', { token });
  assert.equal(me.body.user.name, 'Renamed Person', 'the change is stored, not just echoed');
  assert.equal(/passwordHash/.test(JSON.stringify(updated.body)), false);
});

test('a name with markup or nothing to change is refused', async () => {
  const token = await signedInUser();

  const html = await api('PATCH', '/auth/me', { token, body: { name: '<script>alert(1)</script>' } });
  assert.equal(html.status, 422, JSON.stringify(html.body));

  const empty = await api('PATCH', '/auth/me', { token, body: {} });
  assert.equal(empty.status, 422);

  const anon = await api('PATCH', '/auth/me', { body: { name: 'Nobody' } });
  assert.equal(anon.status, 401);
});
