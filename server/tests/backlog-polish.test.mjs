import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, uniqueEmail } from './helpers.mjs';

/**
 * The held backlog items that live on the API.
 *
 * L1: a profile name could be saved blank, so an account could end up with no name and every
 * invoice read "Hi ,". N1: a refresh token kept working until it expired, so a copied token was
 * usable for its whole life and the copy left no trace.
 */

async function ctx() {
  const s = await startTestServer();
  return { ...s, api: makeApi(s.baseUrl) };
}

test('backlog L1: a blank name is refused, a real one saves', async () => {
  const { close, api } = await ctx();
  try {
    const email = uniqueEmail('bp-name');
    const reg = await api('POST', '/auth/register', { body: { email, password: 'BuyerPass123!', name: 'Blank Name Buyer', role: 'BUYER' } });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    const token = reg.body.accessToken;

    for (const body of [{ name: '' }, { name: '   ' }, { firstName: '  ' }, { lastName: '' }]) {
      const res = await api('PATCH', '/auth/me', { token, body });
      assert.equal(res.status, 422, `${JSON.stringify(body)} must be refused: ${JSON.stringify(res.body)}`);
    }

    const saved = await api('PATCH', '/auth/me', { token, body: { name: 'Renamed Buyer' } });
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    assert.equal(saved.body.user.name, 'Renamed Buyer');
  } finally {
    await close();
  }
});

test('backlog N1: refreshing retires the token that was used', async () => {
  const { close, api } = await ctx();
  try {
    const email = uniqueEmail('bp-refresh');
    const reg = await api('POST', '/auth/register', { body: { email, password: 'BuyerPass123!', name: 'Rotate Buyer', role: 'BUYER' } });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    const first = reg.body.refreshToken;
    assert.ok(first, 'registration returns a refresh token');

    const refreshed = await api('POST', '/auth/refresh', { body: { refreshToken: first } });
    assert.equal(refreshed.status, 200, JSON.stringify(refreshed.body));
    const second = refreshed.body.refreshToken;
    assert.ok(second, 'the refresh answers with a new refresh token');
    assert.notEqual(second, first, 'the token is rotated, not handed back');

    // The copy that was just used is dead: that is what makes a leaked token useless.
    const replay = await api('POST', '/auth/refresh', { body: { refreshToken: first } });
    assert.equal(replay.status, 401, `the used token must be refused: ${JSON.stringify(replay.body)}`);

    // The new one works.
    const again = await api('POST', '/auth/refresh', { body: { refreshToken: second } });
    assert.equal(again.status, 200, JSON.stringify(again.body));
  } finally {
    await close();
  }
});
