import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, uniqueEmail } from './helpers.mjs';
import { disconnectDatabase } from '../src/config/db.js';

/**
 * The seller's settlement account.
 *
 * The profile form collected an account number, an IFSC and a holder name and the schema had no
 * column for any of them, so a seller typed their bank details into a form that dropped them. The
 * account is stored now, checked before it is stored, and returned in full only to its owner.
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

async function makeSeller() {
  const email = uniqueEmail('payoutseller');
  const res = await api('POST', '/auth/register', {
    body: {
      email,
      password: 'SellerPass123!',
      name: 'Payout Seller',
      role: 'SELLER',
      companyName: 'Payout Trading Co',
      companyCity: 'Ghaziabad',
      companyState: 'Uttar Pradesh',
    },
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return { token: res.body.accessToken, email };
}

const validAccount = {
  payoutAccountHolder: 'Payout Seller',
  payoutAccountNumber: '50100234567890',
  payoutIfsc: 'HDFC0001234',
  payoutUpiId: 'payout@okhdfc',
};

test('the seller saves a payout account and reads it back in full', async () => {
  const seller = await makeSeller();

  const saved = await api('POST', '/company', { token: seller.token, body: validAccount });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.equal(saved.body.company.payoutAccountNumber, validAccount.payoutAccountNumber);
  assert.equal(saved.body.company.payoutIfsc, validAccount.payoutIfsc);

  // The owner gets the whole number back: the payout run needs it.
  const mine = await api('GET', '/company', { token: seller.token });
  assert.equal(mine.status, 200, JSON.stringify(mine.body));
  assert.equal(mine.body.company.payoutAccountHolder, 'Payout Seller');
  assert.equal(mine.body.company.payoutAccountNumber, validAccount.payoutAccountNumber);
  assert.equal(mine.body.company.payoutUpiId, 'payout@okhdfc');
});

test('an IFSC or account number that cannot be paid to is refused and nothing is stored', async () => {
  const seller = await makeSeller();

  const badIfsc = await api('POST', '/company', {
    token: seller.token,
    body: { ...validAccount, payoutIfsc: 'HDFC1234' },
  });
  assert.equal(badIfsc.status, 400, JSON.stringify(badIfsc.body));
  assert.match(String(badIfsc.body.message), /IFSC/i);

  const badNumber = await api('POST', '/company', {
    token: seller.token,
    body: { ...validAccount, payoutAccountNumber: 'ABC12345' },
  });
  assert.equal(badNumber.status, 400, JSON.stringify(badNumber.body));
  assert.match(String(badNumber.body.message), /account number/i);

  const noHolder = await api('POST', '/company', {
    token: seller.token,
    body: { ...validAccount, payoutAccountHolder: '' },
  });
  assert.equal(noHolder.status, 400, JSON.stringify(noHolder.body));

  const mine = await api('GET', '/company', { token: seller.token });
  assert.equal(mine.body.company.payoutAccountNumber, null, 'a refused save stores nothing');
});

test('the account is editable and can be cleared', async () => {
  const seller = await makeSeller();
  await api('POST', '/company', { token: seller.token, body: validAccount });

  const changed = await api('POST', '/company', {
    token: seller.token,
    body: { ...validAccount, payoutAccountNumber: '99988877766655', payoutUpiId: '' },
  });
  assert.equal(changed.status, 200, JSON.stringify(changed.body));
  assert.equal(changed.body.company.payoutAccountNumber, '99988877766655');
  assert.equal(changed.body.company.payoutUpiId, null, 'an empty UPI id is removed');

  const cleared = await api('POST', '/company', {
    token: seller.token,
    body: { payoutAccountHolder: '', payoutAccountNumber: '', payoutIfsc: '', payoutUpiId: '' },
  });
  assert.equal(cleared.status, 200, JSON.stringify(cleared.body));
  assert.equal(cleared.body.company.payoutAccountNumber, null);
  assert.equal(cleared.body.company.payoutIfsc, null);
});

test('saving the business details alone leaves the payout account alone', async () => {
  const seller = await makeSeller();
  await api('POST', '/company', { token: seller.token, body: validAccount });

  const other = await api('POST', '/company', {
    token: seller.token,
    body: { companyName: 'Payout Trading Co', city: 'Noida', state: 'Uttar Pradesh' },
  });
  assert.equal(other.status, 200, JSON.stringify(other.body));
  assert.equal(other.body.company.payoutAccountNumber, validAccount.payoutAccountNumber);
});
