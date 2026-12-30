// Row 10, the price half: a seller changing the asking price after an offer was made must not
// rewrite the deal the buyer accepted.
const BASE = process.env.API_URL || 'http://127.0.0.1:5139/api';
const api = async (method, path, { body, token } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const stamp = Date.now();
const reg = async (role, tag) => (await api('POST', '/auth/register', { body: { email: `pc-${tag}-${stamp}@example.test`, password: 'PricePass123!', name: `PC ${tag}`, role } })).body?.accessToken;
const seller = await reg('SELLER', 'seller');
const buyer = await reg('BUYER', 'buyer');

const listing = await api('POST', '/inventory', { token: seller, body: { title: 'Price change lot', category: 'Industrial Machinery', condition: 'NEW_UNUSED', quantity: 5, unitPrice: 1000 } });
const itemId = listing.body?.item?.id || listing.body?.inventoryItem?.id;
const rfq = await api('POST', '/rfqs', { token: buyer, body: { inventoryItemId: itemId, quantity: 1, requestedPrice: 800 } });
const rfqId = rfq.body?.rfq?.id;
const offer = await api('POST', '/offers', { token: seller, body: { rfqId, amount: 800, quantity: 1 } });
const offerId = offer.body?.offer?.id;

// The seller raises the asking price while the offer is still on the table.
const repriced = await api('PUT', `/inventory/${itemId}`, { token: seller, body: { unitPrice: 1200 } });
console.log('repriced:', repriced.status);

const accepted = await api('POST', `/offers/${offerId}/accept`, { token: buyer });
const total = Number(accepted.body?.order?.totalAmount);
console.log('accept:', accepted.status, 'order total:', total);
console.log(total === 800 ? 'PASS | the accepted offer priced the order, not the later asking price' : `FAIL | order total ${total} does not match the accepted offer of 800`);
