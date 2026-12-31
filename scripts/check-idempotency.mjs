// Row 7: the same Idempotency-Key sent twice must produce one record and the original response.
// Runs against a live API (CI boots one against its own Postgres) and exits non-zero on failure.
const BASE = process.env.API_URL || 'http://127.0.0.1:5141/api';
const call = async (method, path, { body, token, key } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  if (key) headers['Idempotency-Key'] = key;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, replay: r.headers.get('Idempotent-Replay'), body: await r.json().catch(() => ({})) };
};

const failures = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name} | ${detail}`);
  if (!ok) failures.push(name);
};

const stamp = Date.now();
const reg = async (role, tag) => (await call('POST', '/auth/register', {
  body: { email: `idem-${tag}-${stamp}@example.test`, password: 'IdemPass123!', name: `Idem ${tag}`, role },
})).body?.accessToken;

const seller = await reg('SELLER', 'seller');
const buyer = await reg('BUYER', 'buyer');

// 1. Creating a listing twice with one key creates one listing and replays the first answer.
const listingKey = `listing-${stamp}`;
const listingBody = { title: 'Idempotency test lot', category: 'Industrial Machinery', condition: 'NEW_UNUSED', quantity: 3, unitPrice: 500 };
const firstListing = await call('POST', '/inventory', { token: seller, key: listingKey, body: listingBody });
const secondListing = await call('POST', '/inventory', { token: seller, key: listingKey, body: listingBody });
const itemId = firstListing.body?.item?.id || firstListing.body?.inventoryItem?.id;
const replayId = secondListing.body?.item?.id || secondListing.body?.inventoryItem?.id;
const listingCount = (await call('GET', '/inventory?limit=100', { token: seller })).body?.items
  ?.filter((i) => (i.title || i.productName) === 'Idempotency test lot').length;
check('listing replay', firstListing.status === 201 && itemId && replayId === itemId && listingCount === 1,
  `first ${firstListing.status} ${itemId}, replay ${secondListing.status} ${replayId} (header ${secondListing.replay}), records ${listingCount}`);

// 2. Same for an RFQ from the buyer.
const rfqKey = `rfq-${stamp}`;
const rfqBody = { inventoryItemId: itemId, quantity: 1, requestedPrice: 400 };
const firstRfq = await call('POST', '/rfqs', { token: buyer, key: rfqKey, body: rfqBody });
const secondRfq = await call('POST', '/rfqs', { token: buyer, key: rfqKey, body: rfqBody });
check('rfq replay', firstRfq.status === 201 && firstRfq.body?.rfq?.id === secondRfq.body?.rfq?.id,
  `first ${firstRfq.status} ${firstRfq.body?.rfq?.id}, replay ${secondRfq.status} ${secondRfq.body?.rfq?.id} (header ${secondRfq.replay})`);

// 3. A real order, then two payment intents with one key: one payment, one answer.
const rfqId = firstRfq.body?.rfq?.id;
const offer = await call('POST', '/offers', { token: seller, body: { rfqId, amount: 400, quantity: 1 } });
const offerId = offer.body?.offer?.id;
const accepted = await call('POST', `/offers/${offerId}/accept`, {
  token: buyer,
  body: { shippingAddress: 'Plot 7, Sector 63, Noida, 201301' },
});
const orderId = accepted.body?.order?.id;

if (orderId) {
  const intentKey = `intent-${stamp}`;
  const firstIntent = await call('POST', '/payments/intent', { token: buyer, key: intentKey, body: { orderId } });
  const secondIntent = await call('POST', '/payments/intent', { token: buyer, key: intentKey, body: { orderId } });
  const firstId = firstIntent.body?.payment?.id;
  const replayIntentId = secondIntent.body?.payment?.id;
  check('payment intent replay',
    firstIntent.status >= 200 && firstIntent.status < 300 && firstId && replayIntentId === firstId,
    `first ${firstIntent.status} ${firstId}, replay ${secondIntent.status} ${replayIntentId} (header ${secondIntent.replay})`);
} else {
  check('payment intent replay', false, `could not create an order to pay for (accept returned ${accepted.status}: ${accepted.body?.message})`);
}

if (failures.length) {
  console.log(`\n${failures.length} idempotency check(s) failed: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nAll idempotency checks passed.');
