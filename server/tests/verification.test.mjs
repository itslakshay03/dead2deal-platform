import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';

/**
 * Phase 5: GSTIN and company verification.
 *
 * The point of these tests is the honesty of the claim, not the plumbing: a well-formed
 * GSTIN is not a verified business, and only an explicit decision moves a company to
 * VERIFIED.
 */
process.env.GSTIN_PROVIDER = 'manual';

const { startTestServer, makeApi, uniqueEmail } = await import('./helpers.mjs');
const { prisma } = await import('../src/config/db.js');

const { gstinChecksumChar } = await import('../src/utils/gstin.js');

/**
 * A checksum-valid GSTIN that has never been used before. The database persists between
 * runs, so a fixed sample number would collide with the company an earlier run registered.
 */
function uniqueGstin(stateCode = '27') {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const pick = (set) => set[Math.floor(Math.random() * set.length)];
  const pan =
    pick(letters) + pick(letters) + pick(letters) + pick(letters) + pick(letters) +
    String(Math.floor(Math.random() * 10000)).padStart(4, '0') +
    pick(letters);
  const first14 = `${stateCode}${pan}1Z`;
  return first14 + gstinChecksumChar(first14);
}

const VALID_GSTIN = uniqueGstin();
const GSTINS = [VALID_GSTIN, uniqueGstin('29'), uniqueGstin('07'), uniqueGstin('24')];

async function registerSeller(api, name = 'Verified Seller') {
  const email = uniqueEmail('gst-seller');
  const res = await api('POST', '/auth/register', {
    body: { email, password: 'SellerPass123!', name, role: 'SELLER' },
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return { token: res.body.accessToken, userId: res.body.user.id, email };
}

async function makeAdmin(api) {
  const email = uniqueEmail('gst-admin');
  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash('AdminPass123!', 10),
      name: 'Verification Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  const login = await api('POST', '/auth/login', { body: { email, password: 'AdminPass123!', portal: 'admin' } });
  assert.equal(login.status, 200, JSON.stringify(login.body));
  return login.body.accessToken;
}

test('a checksum-valid GSTIN is queued, not verified', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const seller = await registerSeller(api);
    const company = await api('POST', '/company', {
      token: seller.token,
      body: { companyName: 'Menon Industrial Supply', city: 'Noida', state: 'Uttar Pradesh' },
    });
    assert.equal(company.status, 201, JSON.stringify(company.body));

    const submit = await api('POST', '/company/gstin', {
      token: seller.token,
      body: { gstin: VALID_GSTIN, legalName: 'MENON INDUSTRIAL SUPPLY' },
    });
    assert.equal(submit.status, 200, JSON.stringify(submit.body));
    assert.equal(submit.body.result.valid, true);
    assert.equal(submit.body.result.status, 'PENDING', 'a good format is not a verification');
    assert.equal(submit.body.company.isVerified, false);

    const stored = await prisma.company.findUnique({ where: { id: submit.body.company.id } });
    assert.equal(stored.gstinStatus, 'PENDING');
    assert.equal(stored.isVerified, false);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a GSTIN with a bad checksum is rejected outright', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const seller = await registerSeller(api);
    await api('POST', '/company', { token: seller.token, body: { companyName: 'Typo Trading Co' } });
    // The replacement character must differ from the real checksum character: taking a random
    // valid GSTIN and overwriting its last character with 'X' produces a VALID GSTIN whenever the
    // checksum happens to be 'X' (about one run in thirty-six), and the test then fails on
    // correct behaviour. Build the bad value from the value it replaces.
    const valid = uniqueGstin();
    const bad = valid.slice(0, 14) + (valid[14] === 'X' ? 'Y' : 'X');
    const submit = await api('POST', '/company/gstin', { token: seller.token, body: { gstin: bad } });
    assert.equal(submit.status, 200);
    assert.equal(submit.body.result.valid, false);
    assert.equal(submit.body.company.gstinStatus, 'MISMATCH');
    assert.equal(submit.body.company.isVerified, false);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('an admin decision verifies the company and writes an audit entry', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const seller = await registerSeller(api, 'Anita Deshmukh');
    const gstin = GSTINS[1];
    const company = await api('POST', '/company', {
      token: seller.token,
      body: { companyName: 'Deshmukh Pumps', city: 'Pune', state: 'Maharashtra' },
    });
    const submitted = await api('POST', '/company/gstin', {
      token: seller.token,
      body: { gstin, legalName: 'DESHMUKH PUMPS' },
    });
    assert.equal(submitted.status, 200, JSON.stringify(submitted.body));

    const adminToken = await makeAdmin(api);
    const queue = await api('GET', '/admin/verifications?status=PENDING', { token: adminToken });
    assert.equal(queue.status, 200, JSON.stringify(queue.body));
    const row = queue.body.companies.find((c) => c.id === company.body.company.id);
    assert.ok(row, 'the submitted company is in the review queue');

    const review = await api('POST', `/admin/verifications/${row.id}/review`, {
      token: adminToken,
      body: { decision: 'VERIFIED', note: 'Matched on the GST portal' },
    });
    assert.equal(review.status, 200, JSON.stringify(review.body));
    assert.equal(review.body.company.isVerified, true);
    assert.equal(review.body.company.gstinStatus, 'VERIFIED');

    const audit = await prisma.auditLog.findFirst({ where: { entityId: row.id, action: 'GSTIN_VERIFIED' } });
    assert.ok(audit, 'the decision is auditable');

    // The seller sees the new state on their own company record.
    const mine = await api('GET', '/company', { token: seller.token });
    assert.equal(mine.body.company.gstinStatus, 'VERIFIED');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('a rejection leaves the business unverified and records the reason', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const seller = await registerSeller(api);
    const company = await api('POST', '/company', { token: seller.token, body: { companyName: 'Unclear Traders' } });
    const submitted = await api('POST', '/company/gstin', { token: seller.token, body: { gstin: GSTINS[2] } });
    assert.equal(submitted.status, 200, JSON.stringify(submitted.body));

    const adminToken = await makeAdmin(api);
    const review = await api('POST', `/admin/verifications/${company.body.company.id}/review`, {
      token: adminToken,
      body: { decision: 'REJECTED', note: 'Legal name did not match the GST record' },
    });
    assert.equal(review.status, 200, JSON.stringify(review.body));
    assert.equal(review.body.company.isVerified, false);

    const stored = await prisma.company.findUnique({ where: { id: company.body.company.id } });
    assert.equal(stored.gstinStatus, 'REJECTED');
    assert.equal(stored.gstinRawResult.adminReview.note, 'Legal name did not match the GST record');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('only an admin can decide a verification', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const seller = await registerSeller(api);
    const company = await api('POST', '/company', { token: seller.token, body: { companyName: 'Self Approve Ltd' } });
    const submitted = await api('POST', '/company/gstin', { token: seller.token, body: { gstin: GSTINS[3] } });
    assert.equal(submitted.status, 200, JSON.stringify(submitted.body));

    const attempt = await api('POST', `/admin/verifications/${company.body.company.id}/review`, {
      token: seller.token,
      body: { decision: 'VERIFIED' },
    });
    assert.equal(attempt.status, 403, 'a seller cannot verify themselves');

    const stored = await prisma.company.findUnique({ where: { id: company.body.company.id } });
    assert.equal(stored.isVerified, false);
  } finally {
    await close();
    await prisma.$disconnect();
  }
});

test('the same GSTIN cannot be registered to two companies', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const first = await registerSeller(api, 'First Owner');
    await api('POST', '/company', { token: first.token, body: { companyName: 'First Owner Pvt Ltd' } });
    const shared = uniqueGstin('09');
    const ok = await api('POST', '/company/gstin', { token: first.token, body: { gstin: shared } });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));

    const second = await registerSeller(api, 'Second Taker');
    await api('POST', '/company', { token: second.token, body: { companyName: 'Second Taker Pvt Ltd' } });
    const clash = await api('POST', '/company/gstin', { token: second.token, body: { gstin: shared } });
    assert.equal(clash.status, 409, `a GSTIN belongs to one company: ${JSON.stringify(clash.body)}`);
    assert.equal(clash.body.code, 'GSTIN_ALREADY_REGISTERED', JSON.stringify(clash.body));
  } finally {
    await close();
    await prisma.$disconnect();
  }
});
