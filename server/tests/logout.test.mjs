import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, uniqueEmail } from './helpers.mjs';
import { disconnectDatabase } from '../src/config/db.js';

/**
 * Signing out has to end the session it was signed in with.
 *
 * A JWT is a signed claim that stays valid until it expires, so deleting the refresh token left the
 * access token working for the rest of its lifetime: a person who signed out on a shared machine
 * still had a working session for up to fifteen minutes.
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

async function signedInBuyer() {
  const email = uniqueEmail('logout');
  const password = 'BuyerPass123!';
  const registered = await api('POST', '/auth/register', {
    body: { email, password, name: 'Sign Out Buyer', role: 'BUYER' },
  });
  assert.equal(registered.status, 201, JSON.stringify(registered.body));
  return { email, password, token: registered.body.accessToken };
}

test('the access token is refused after sign-out', async () => {
  const buyer = await signedInBuyer();

  const before = await api('GET', '/auth/me', { token: buyer.token });
  assert.equal(before.status, 200, JSON.stringify(before.body));

  const out = await api('POST', '/auth/logout', { token: buyer.token, body: {} });
  assert.equal(out.status, 200, JSON.stringify(out.body));

  const after = await api('GET', '/auth/me', { token: buyer.token });
  assert.equal(after.status, 401, 'the token that signed out no longer works');
  assert.match(String(after.body.message), /session/i);
});

test('signing in again after signing out works', async () => {
  const buyer = await signedInBuyer();
  await api('POST', '/auth/logout', { token: buyer.token, body: {} });

  const login = await api('POST', '/auth/login', {
    body: { email: buyer.email, password: buyer.password, portal: 'portal' },
  });
  assert.equal(login.status, 200, JSON.stringify(login.body));

  const me = await api('GET', '/auth/me', { token: login.body.accessToken });
  assert.equal(me.status, 200, 'a token issued after the cutoff is accepted');
});
