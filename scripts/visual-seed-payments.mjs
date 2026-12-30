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
const seller = await api('POST', '/auth/register', { body: { email: `pay-seller-${stamp}@example.test`, password: 'SellerPass123!', name: 'Ravi Menon', role: 'SELLER' } });
const buyer = await api('POST', '/auth/register', { body: { email: `pay-buyer-${stamp}@example.test`, password: 'BuyerPass123!', name: 'Anita Deshmukh', role: 'BUYER' } });
const item = await api('POST', '/inventory', { token: seller.body.accessToken, body: { title: 'Grundfos CR 10-5 centrifugal pump', category: 'Industrial Pumps', quantity: 24, unitPrice: 48500, condition: 'USED', locationCity: 'Noida', locationState: 'Uttar Pradesh' } });

const orderA = await api('POST', '/orders', { token: buyer.body.accessToken, body: { inventoryItemId: item.body.item.id, quantity: 2, shippingAddress: 'Plot 4, Sector 62, Noida' } });
const payA = await api('POST', '/payments/intent', { token: buyer.body.accessToken, body: { orderId: orderA.body.order.id } });
const simA = await api('POST', `/payments/${payA.body.payment.id}/simulate`, { token: buyer.body.accessToken, body: { outcome: 'captured' } });

const orderB = await api('POST', '/orders', { token: buyer.body.accessToken, body: { inventoryItemId: item.body.item.id, quantity: 1, shippingAddress: 'Plot 4, Sector 62, Noida' } });
const payB = await api('POST', '/payments/intent', { token: buyer.body.accessToken, body: { orderId: orderB.body.order.id } });

console.log('seed', seller.status, buyer.status, item.status, orderA.status, payA.status, simA.status, orderB.status, payB.status);
fs.writeFileSync('/tmp/seed-pay.json', JSON.stringify({
  buyerToken: buyer.body.accessToken, buyerRefresh: buyer.body.refreshToken,
  sellerToken: seller.body.accessToken, sellerRefresh: seller.body.refreshToken,
  orderA: orderA.body.order.id, orderB: orderB.body.order.id,
  paymentA: payA.body.payment.id, paymentB: payB.body.payment.id,
}, null, 2));
