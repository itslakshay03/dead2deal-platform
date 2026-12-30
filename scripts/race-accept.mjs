// Row 11: two buyers accepting an offer for the last unit at the same time must produce one
// winner and one refusal that states the real stock - never two orders for one unit.
const BASE = process.env.API_URL || 'http://127.0.0.1:5117/api';
const api = async (method, path, { body, token } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const stamp = Date.now();
const reg = async (role, tag) => (await api('POST', '/auth/register', { body: { email: `race-${tag}-${stamp}@example.test`, password: 'RacePass123!', name: `Race ${tag}`, role } })).body?.accessToken;

const sellerToken = await reg('SELLER', 'seller');
const buyerAToken = await reg('BUYER', 'buyerA');
const buyerBToken = await reg('BUYER', 'buyerB');

const listing = await api('POST', '/inventory', {
  token: sellerToken,
  body: { title: 'Race test lot', category: 'Industrial Machinery', condition: 'NEW_UNUSED', quantity: 1, unitPrice: 1000 },
});
const itemId = listing.body?.item?.id || listing.body?.data?.id || listing.body?.inventoryItem?.id;
console.log('listing', listing.status, itemId);

const rfqA = await api('POST', '/rfqs', { token: buyerAToken, body: { inventoryItemId: itemId, quantity: 1, requestedPrice: 900 } });
const rfqB = await api('POST', '/rfqs', { token: buyerBToken, body: { inventoryItemId: itemId, quantity: 1, requestedPrice: 950 } });
console.log('rfqs', rfqA.status, rfqB.status);
const idA = rfqA.body?.rfq?.id || rfqA.body?.data?.id;
const idB = rfqB.body?.rfq?.id || rfqB.body?.data?.id;

const offerA = await api('POST', '/offers', { token: sellerToken, body: { rfqId: idA, amount: 900, quantity: 1 } });
const offerB = await api('POST', '/offers', { token: sellerToken, body: { rfqId: idB, amount: 950, quantity: 1 } });
console.log('offers', offerA.status, offerB.status);
const oA = offerA.body?.offer?.id || offerA.body?.data?.id;
const oB = offerB.body?.offer?.id || offerB.body?.data?.id;

// Both accepted at once, by the buyers who own each RFQ.
const [ra, rb] = await Promise.all([
  api('POST', `/offers/${oA}/accept`, { token: buyerAToken }),
  api('POST', `/offers/${oB}/accept`, { token: buyerBToken }),
]);
const codes = [ra.status, rb.status].sort();
const winner = codes.filter((c) => c === 200).length;
const loser = [ra, rb].find((r) => r.status !== 200);
console.log(`accept A: ${ra.status} ${ra.body?.message || ''}`);
console.log(`accept B: ${rb.status} ${rb.body?.message || ''}`);
console.log(winner === 1 && loser ? `PASS | one winner, one refusal: "${loser.body?.message}"` : 'FAIL | both accepts did not resolve to one winner');
const item = await api('GET', `/inventory/${itemId}`, { token: sellerToken });
console.log('stock after:', item.body?.item?.quantity ?? item.body?.quantity ?? 'unknown', 'status:', item.body?.item?.status ?? item.body?.status ?? 'unknown');
