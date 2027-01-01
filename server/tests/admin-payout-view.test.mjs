import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { startTestServer, makeApi, uniqueEmail, seedParties } from './helpers.mjs';
import { prisma, disconnectDatabase } from '../src/config/db.js';

/**
 * The operations desk can see where a seller's money goes.
 *
 * A payout run needs the account, and the desk had no way to read one: the settlement account was
 * collected on the seller's settings page and stored, and no admin page showed it, so paying a
 * seller meant asking them again. The desk sees the account holder, the last four digits, the
 * IFSC and a masked UPI handle, next to the order's payout figure. The whole number stays in the
 * database and is returned only to the seller who owns it.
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

async function makeAdmin() {
  const email = uniqueEmail('payout-admin');
  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash('AdminPass123!', 10),
      name: 'Payout Desk Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  const login = await api('POST', '/auth/login', { body: { email, password: 'AdminPass123!', portal: 'admin' } });
  assert.equal(login.status, 200, JSON.stringify(login.body));
  return login.body.accessToken;
}

const ACCOUNT = {
  payoutAccountHolder: 'Rakesh Menon',
  payoutAccountNumber: '50100234567890',
  payoutIfsc: 'HDFC0001234',
  payoutUpiId: 'rakesh.menon@okhdfc',
};

async function sellerWithAccount() {
  const parties = await seedParties(api, { quantity: 3, unitPrice: 1000 });
  // seedParties registers a seller with no business details, so this save also creates the
  // company; a save that only carries the settlement account is refused without one.
  const saved = await api('POST', '/company', {
    token: parties.sellerToken,
    body: { companyName: 'Desk Payout Traders', city: 'Noida', state: 'Uttar Pradesh', ...ACCOUNT },
  });
  assert.ok([200, 201].includes(saved.status), JSON.stringify(saved.body));
  assert.equal(saved.body.company.payoutAccountNumber, ACCOUNT.payoutAccountNumber);
  return parties;
}

test('the seller still reads their own account in full', async () => {
  const parties = await sellerWithAccount();
  const mine = await api('GET', '/company', { token: parties.sellerToken });
  assert.equal(mine.status, 200, JSON.stringify(mine.body));
  assert.equal(mine.body.company.payoutAccountNumber, ACCOUNT.payoutAccountNumber);
  assert.equal(mine.body.company.payoutIfsc, ACCOUNT.payoutIfsc);
});

test('the seller detail page carries a masked account and no stored number', async () => {
  const parties = await sellerWithAccount();
  const admin = await makeAdmin();

  const detail = await api('GET', `/admin/sellers/${parties.sellerId}`, { token: admin });
  assert.equal(detail.status, 200, JSON.stringify(detail.body));
  const seller = detail.body.seller;
  assert.equal(seller.payout.onFile, true);
  assert.equal(seller.payout.accountHolder, 'Rakesh Menon');
  assert.equal(seller.payout.accountNumber, '****7890', 'the last four digits are what a statement shows');
  assert.equal(seller.payout.ifsc, 'HDFC0001234');
  assert.equal(seller.payout.upiId, 'ra******@okhdfc');
  assert.equal(seller.company.payoutAccountNumber, undefined, 'the stored number is not in the admin payload');
  assert.equal(seller.company.payoutIfsc, undefined, 'nor the stored IFSC');
});

test('the seller list carries the same masked summary', async () => {
  const parties = await sellerWithAccount();
  const admin = await makeAdmin();

  const list = await api('GET', '/admin/sellers?limit=100', { token: admin });
  assert.equal(list.status, 200, JSON.stringify(list.body));
  const row = list.body.items.find((item) => item.id === parties.sellerId);
  assert.ok(row, 'the seller is in the list');
  assert.equal(row.payout.accountNumber, '****7890');
  assert.equal(row.company.payoutAccountNumber, undefined);
});

test('the order detail says where the payout goes, masked', async () => {
  const parties = await sellerWithAccount();
  const admin = await makeAdmin();

  const order = await api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity: 1, shippingAddress: 'Plot 8, Sector 62, Noida, 201309' },
  });
  assert.equal(order.status, 201, JSON.stringify(order.body));

  const detail = await api('GET', `/admin/orders/${order.body.order.id}`, { token: admin });
  assert.equal(detail.status, 200, JSON.stringify(detail.body));
  assert.equal(detail.body.order.sellerPayout.onFile, true);
  assert.equal(detail.body.order.sellerPayout.accountHolder, 'Rakesh Menon');
  assert.equal(detail.body.order.sellerPayout.accountNumber, '****7890');
  assert.equal(detail.body.order.sellerPayout.ifsc, 'HDFC0001234');
  assert.ok(!JSON.stringify(detail.body).includes(ACCOUNT.payoutAccountNumber), 'the whole number is nowhere in the payload');
});

test('a seller with no account is reported as having none, and a seller cannot read the desk view', async () => {
  const parties = await seedParties(api, { quantity: 2, unitPrice: 500 });
  const admin = await makeAdmin();

  const detail = await api('GET', `/admin/sellers/${parties.sellerId}`, { token: admin });
  assert.equal(detail.status, 200, JSON.stringify(detail.body));
  assert.equal(detail.body.seller.payout.onFile, false);
  assert.equal(detail.body.seller.payout.accountNumber, null);

  const asSeller = await api('GET', `/admin/sellers/${parties.sellerId}`, { token: parties.sellerToken });
  assert.equal(asSeller.status, 403, 'the desk view is admin only');
});
