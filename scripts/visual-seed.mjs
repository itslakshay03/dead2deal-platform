import fs from 'node:fs';
const BASE = 'http://127.0.0.1:5055/api';
const api = async (method, path, { body, token } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const stamp = Date.now();
const seller = await api('POST', '/auth/register', { body: { email: `shot-seller-${stamp}@example.test`, password: 'SellerPass123!', name: 'Ravi Menon', role: 'SELLER' } });
const buyer = await api('POST', '/auth/register', { body: { email: `shot-buyer-${stamp}@example.test`, password: 'BuyerPass123!', name: 'Anita Deshmukh', role: 'BUYER' } });
const item = await api('POST', '/inventory', { token: seller.body.accessToken, body: { title: 'Grundfos CR 10-5 centrifugal pump', category: 'Industrial Pumps', quantity: 24, unitPrice: 48500, condition: 'USED', locationCity: 'Noida', locationState: 'Uttar Pradesh' } });
const rfq = await api('POST', '/rfqs', { token: buyer.body.accessToken, body: { inventoryItemId: item.body.item.id, quantity: 4, requestedPrice: 44000, message: 'Need four units delivered to Pune by the 20th.' } });
const offer = await api('POST', '/offers', { token: seller.body.accessToken, body: { rfqId: rfq.body.rfq.id, amount: 46500, quantity: 4, message: 'Can do 46,500 with delivery in 10 days.' } });
console.log('seed', seller.status, buyer.status, item.status, rfq.status, offer.status);
fs.writeFileSync('/tmp/seed.json', JSON.stringify({
  sellerToken: seller.body.accessToken, sellerRefresh: seller.body.refreshToken,
  buyerToken: buyer.body.accessToken, buyerRefresh: buyer.body.refreshToken,
  itemId: item.body.item.id, offerId: offer.body.offer.id, rfqId: rfq.body.rfq.id,
}, null, 2));
