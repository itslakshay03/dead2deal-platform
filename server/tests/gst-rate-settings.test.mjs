import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * The GST rate desk is the only place the per-category rates are set, and every new order is
 * priced from them. A save therefore has to be two things at once: strict about what it accepts,
 * and additive, so a screen that sends one category cannot wipe the other twelve.
 *
 * Both rules are pinned here. The failure this replaces: a save carrying one unknown key replaced
 * the whole map, and every order on the platform then refused to price with
 * "the GST rate for <category> is not configured".
 */
const bcrypt = (await import('bcryptjs')).default ?? (await import('bcryptjs'));
const { startTestServer, makeApi, uniqueEmail } = await import('./helpers.mjs');
const { prisma } = await import('../src/config/db.js');
const { LISTING_CATEGORIES } = await import('../src/constants/categories.js');

async function makeAdmin(api) {
  const email = uniqueEmail('gstadmin');
  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash('AdminPass123!', 10),
      name: 'GST Desk',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  const login = await api('POST', '/auth/login', { body: { email, password: 'AdminPass123!', portal: 'admin' } });
  assert.equal(login.status, 200, JSON.stringify(login.body));
  return login.body.accessToken;
}

test('an unknown category is refused and the saved rates are untouched', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const token = await makeAdmin(api);
    const before = await api('GET', '/admin/settings', { token });
    assert.equal(before.status, 200);

    const res = await api('PUT', '/admin/settings/goods-gst-rates', {
      token,
      body: { rates: { 'Not A Category': 5 } },
    });
    assert.equal(res.status, 400, JSON.stringify(res.body));
    assert.match(String(res.body.message), /category/i);

    const after = await api('GET', '/admin/settings', { token });
    assert.deepEqual(after.body.goodsGstRates, before.body.goodsGstRates, 'a refused save changes nothing');
    assert.equal(
      Object.keys(after.body.goodsGstRates).length,
      LISTING_CATEGORIES.length,
      'every category still has a rate'
    );
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('saving one category keeps the other categories as they were', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const token = await makeAdmin(api);
    const res = await api('PUT', '/admin/settings/goods-gst-rates', {
      token,
      body: { rates: { 'Metals & Raw Materials': 12 } },
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const after = await api('GET', '/admin/settings', { token });
    assert.equal(after.body.goodsGstRates['Metals & Raw Materials'], 12);
    for (const category of LISTING_CATEGORIES) {
      if (category === 'Metals & Raw Materials') continue;
      assert.ok(
        Object.prototype.hasOwnProperty.call(after.body.goodsGstRates, category),
        `${category} keeps its rate when another category is saved`
      );
    }
    assert.equal(Object.keys(after.body.goodsGstRates).length, LISTING_CATEGORIES.length);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a rate outside 0-28 is refused instead of being dropped silently', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const token = await makeAdmin(api);
    const set = await api('PUT', '/admin/settings/goods-gst-rates', {
      token,
      body: { rates: { 'Metals & Raw Materials': 12 } },
    });
    assert.equal(set.status, 200);

    const res = await api('PUT', '/admin/settings/goods-gst-rates', {
      token,
      body: { rates: { 'Metals & Raw Materials': 500 } },
    });
    assert.equal(res.status, 400, JSON.stringify(res.body));

    const after = await api('GET', '/admin/settings', { token });
    assert.equal(after.body.goodsGstRates['Metals & Raw Materials'], 12, 'the old rate stands');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a buyer cannot save rates', async () => {
  const { baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const email = uniqueEmail('gstbuyer');
    const reg = await api('POST', '/auth/register', {
      body: { email, password: 'BuyerPass123!', name: 'Rate Buyer', role: 'BUYER' },
    });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    const res = await api('PUT', '/admin/settings/goods-gst-rates', {
      token: reg.body.accessToken,
      body: { rates: { 'Metals & Raw Materials': 5 } },
    });
    assert.equal(res.status, 403);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});
