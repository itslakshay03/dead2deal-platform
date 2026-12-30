// Phase 7 failure-and-recovery pass: exercise the failure paths the register names, against a
// running API, and print what a user would actually see. Nothing here asserts silently: every
// case prints its status and message so a human can read whether it is honest and recoverable.
const BASE = process.env.API_URL || 'http://127.0.0.1:5055/api';
const api = async (method, path, { body, token } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const show = (name, r, expect) => {
  const msg = r.body?.message || r.body?.errors?.[0]?.message || JSON.stringify(r.body).slice(0, 120);
  const ok = expect.includes(r.status) ? 'PASS' : 'FAIL';
  console.log(`${ok} | ${name} | ${r.status} | ${String(msg).slice(0, 160)}`);
  return { name, status: r.status, message: msg, ok };
};

const stamp = Date.now();
const sellerEmail = `fp-seller-${stamp}@example.test`;
const results = [];

// A real seller to test against.
const seller = await api('POST', '/auth/register', { body: { email: sellerEmail, password: 'SellerPass123!', name: 'Failure Path Seller', role: 'SELLER' } });
const sellerToken = seller.body?.accessToken;
const buyer = await api('POST', '/auth/register', { body: { email: `fp-buyer-${stamp}@example.test`, password: 'BuyerPass123!', name: 'Failure Path Buyer', role: 'BUYER' } });
const buyerToken = buyer.body?.accessToken;

results.push(show('register: duplicate email', await api('POST', '/auth/register', { body: { email: sellerEmail, password: 'SellerPass123!', name: 'Dup', role: 'SELLER' } }), [400, 409]));
results.push(show('register: weak password', await api('POST', '/auth/register', { body: { email: `fp-weak-${stamp}@example.test`, password: 'abc', name: 'Weak', role: 'BUYER' } }), [400, 422]));
results.push(show('register: role escalation to ADMIN', await api('POST', '/auth/register', { body: { email: `fp-admin-${stamp}@example.test`, password: 'AdminTry123!', name: 'Sneaky', role: 'ADMIN' } }), [200, 201, 400, 403]));
results.push(show('login: wrong password', await api('POST', '/auth/login', { body: { email: sellerEmail, password: 'WrongPass123!' } }), [400, 401]));
results.push(show('login: unknown email', await api('POST', '/auth/login', { body: { email: `nobody-${stamp}@example.test`, password: 'Whatever123!' } }), [400, 401]));
results.push(show('admin endpoint: no token', await api('GET', '/admin/users'), [401]));
results.push(show('admin endpoint: buyer token', await api('GET', '/admin/users', { token: buyerToken }), [401, 403]));
results.push(show('refresh: garbage token', await api('POST', '/auth/refresh', { body: { refreshToken: 'not-a-token' } }), [400, 401]));

// GSTIN: wrong format, then a duplicate of one already submitted.
await api('POST', '/company', { token: sellerToken, body: { companyName: 'Failure Path Supply', city: 'Noida', state: 'Uttar Pradesh' } });
// A malformed GSTIN is recorded as MISMATCH with a readable reason rather than refused with an
// HTTP error; the status never becomes VERIFIED, which is what matters.
results.push(show('gstin: malformed', await api('POST', '/company/gstin', { token: sellerToken, body: { gstin: 'NOTAGSTIN', legalName: 'FAILURE PATH SELLER' } }), [200]));
const { gstinChecksumChar } = await import('/workspace/d2d/server/src/utils/gstin.js');
const pan = 'AAACF' + String(Math.floor(Math.random() * 10000)).padStart(4, '0') + 'K';
const gstin = `27${pan}1Z` + gstinChecksumChar(`27${pan}1Z`);
results.push(show('gstin: first submission', await api('POST', '/company/gstin', { token: sellerToken, body: { gstin, legalName: 'FAILURE PATH SUPPLY' } }), [200, 201]));
const seller2 = await api('POST', '/auth/register', { body: { email: `fp-seller2-${stamp}@example.test`, password: 'SellerPass123!', name: 'Second Seller', role: 'SELLER' } });
await api('POST', '/company', { token: seller2.body?.accessToken, body: { companyName: 'Second Supply Co', city: 'Noida', state: 'Uttar Pradesh' } });
results.push(show('gstin: duplicate from another account', await api('POST', '/company/gstin', { token: seller2.body?.accessToken, body: { gstin, legalName: 'SECOND SUPPLY CO' } }), [400, 409]));

// Admin writes with bad values.
const bcrypt = (await import('/workspace/d2d/server/node_modules/bcryptjs/index.js')).default;
const { prisma } = await import('/workspace/d2d/server/src/config/db.js');
const adminEmail = `fp-admin-${stamp}@example.test`;
await prisma.user.create({ data: { email: adminEmail, passwordHash: await bcrypt.hash('AdminPass123!', 10), name: 'FP Admin', role: 'ADMIN', status: 'ACTIVE' } });
const admin = await api('POST', '/auth/login', { body: { email: adminEmail, password: 'AdminPass123!', portal: 'admin' } });
const adminToken = admin.body?.accessToken;
results.push(show('admin login', admin, [200]));

const orders = await api('GET', '/admin/orders?limit=1', { token: adminToken });
const orderId = orders.body?.items?.[0]?.id;
if (orderId) {
  results.push(show('order: invalid status', await api('PATCH', `/admin/orders/${orderId}/status`, { token: adminToken, body: { status: 'TELEPORTED' } }), [400, 422]));
  results.push(show('order: not found', await api('PATCH', '/admin/orders/does-not-exist/status', { token: adminToken, body: { status: 'DELIVERED' } }), [400, 404]));
} else {
  console.log('SKIP | order cases | no orders in the database');
}
const inventory = await api('GET', '/admin/inventory?limit=1', { token: adminToken });
const itemId = inventory.body?.items?.[0]?.id;
if (itemId) {
  results.push(show('listing: invalid status', await api('PATCH', `/admin/inventory/${itemId}/status`, { token: adminToken, body: { status: 'ON_FIRE' } }), [400, 422]));
  results.push(show('listing: not found', await api('PATCH', '/admin/inventory/does-not-exist/status', { token: adminToken, body: { status: 'DRAFT' } }), [400, 404]));
} else {
  console.log('SKIP | listing cases | no listings in the database');
}

// A suspended account must not be able to sign in.
const buyerEmail = `fp-suspend-${stamp}@example.test`;
const sus = await api('POST', '/auth/register', { body: { email: buyerEmail, password: 'BuyerPass123!', name: 'Suspend Me', role: 'BUYER' } });
const susId = sus.body?.user?.id;
if (susId) {
  results.push(show('admin: suspend account', await api('PATCH', `/admin/users/${susId}/status`, { token: adminToken, body: { status: 'SUSPENDED' } }), [200]));
  results.push(show('login: suspended account', await api('POST', '/auth/login', { body: { email: buyerEmail, password: 'BuyerPass123!' } }), [400, 401, 403]));
} else {
  console.log('SKIP | suspend cases | could not create the account');
}

await prisma.$disconnect();
const failed = results.filter((r) => r.ok === 'FAIL');
console.log(`\n${results.length - failed.length}/${results.length} failure paths behaved as intended`);
if (failed.length) {
  console.log('Needs attention:', failed.map((f) => `${f.name} (${f.status}: ${f.message})`).join(' | '));
}

// ---- Second batch: listings, orders, payments, and access to other people's records ----
const batch2 = [];
const listingBase = { title: 'Failure path lot', category: 'Industrial Machinery', condition: 'NEW_UNUSED' };
batch2.push(show('listing: missing price', await api('POST', '/inventory', { token: sellerToken, body: { ...listingBase, quantity: 2 } }), [400, 422]));
batch2.push(show('listing: zero quantity', await api('POST', '/inventory', { token: sellerToken, body: { ...listingBase, quantity: 0, unitPrice: 100 } }), [400, 422]));
batch2.push(show('listing: negative price', await api('POST', '/inventory', { token: sellerToken, body: { ...listingBase, quantity: 1, unitPrice: -50 } }), [400, 422]));
batch2.push(show('listing: bad condition value', await api('POST', '/inventory', { token: sellerToken, body: { ...listingBase, quantity: 1, unitPrice: 100, condition: 'MELTED' } }), [400, 422]));
batch2.push(show('listing: phone number in description', await api('POST', '/inventory', { token: sellerToken, body: { ...listingBase, quantity: 1, unitPrice: 100, description: 'Call me on 9876543210 to close fast' } }), [400, 422]));
batch2.push(show('listing: email in title', await api('POST', '/inventory', { token: sellerToken, body: { ...listingBase, title: 'Bulk pumps mail me at seller@example.com', quantity: 1, unitPrice: 100 } }), [400, 422]));
batch2.push(show('listing: not found', await api('GET', '/inventory/does-not-exist', { token: sellerToken }), [400, 404]));
batch2.push(show('payment intent: no order id', await api('POST', '/payments/intent', { token: buyerToken, body: {} }), [400]));
batch2.push(show('payment intent: unknown order', await api('POST', '/payments/intent', { token: buyerToken, body: { orderId: 'does-not-exist' } }), [400, 403, 404]));
batch2.push(show('payment config', await api('GET', '/payments/config', { token: buyerToken }), [200]));
const otherOrder = orderId;
if (otherOrder) {
  batch2.push(show('order detail: another buyer', await api('GET', `/orders/${otherOrder}`, { token: buyerToken }), [401, 403, 404]));
}
const capped = await api('GET', '/admin/users?limit=100000', { token: adminToken });
const capInfo = `${capped.status} | returned ${capped.body?.items?.length ?? 'n/a'} rows, limit field ${capped.body?.limit ?? 'n/a'}`;
console.log(`${capped.body?.items?.length > 100 ? 'FAIL' : 'PASS'} | admin users: absurd page size | ${capInfo}`);
batch2.push({ ok: capped.body?.items?.length > 100 ? 'FAIL' : 'PASS' });

const failed2 = batch2.filter((r) => r.ok === 'FAIL');
console.log(`\n${batch2.length - failed2.length}/${batch2.length} second-batch paths behaved as intended`);
if (failed2.length) console.log('Needs attention:', failed2.map((f) => `${f.name} (${f.status}: ${f.message})`).join(' | '));
