const API = process.env.API_URL || 'http://127.0.0.1:5158/api';
const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};
const login = async (email, password, portal) => {
  const r = await call('POST', '/auth/login', { body: { email, password, ...(portal ? { portal } : {}) } });
  const t = r.body?.accessToken || r.body?.tokens?.accessToken || r.body?.data?.accessToken;
  if (!t) throw new Error(`login failed ${email}: ${r.status}`);
  return t;
};

const seller = await login('rajesh@ksbsurplus.in', 'seller123');
const buyer = await login('priya@buildright.in', 'buyer123');
const admin = await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD, 'admin');

const list = await call('GET', '/products?limit=20&sort=price-asc');
const target = list.body.products.find((p) => p.seller?.id === 'seed-seller-ksb' && p.quantity > 2);
const placed = await call('POST', '/orders', { token: buyer, body: { inventoryItemId: target.id, quantity: 1, shippingAddress: 'Plot 14, Sector 62, Noida' } });
const orderId = placed.body?.order?.id;

const intent = await call('POST', '/payments/intent', { token: buyer, body: { orderId } });
const paymentId = intent.body?.payment?.id || intent.body?.paymentId;
console.log(`payment intent: ${intent.status} id=${paymentId}`);

const simulate = await call('POST', `/payments/${paymentId}/simulate`, { token: buyer, body: { outcome: 'success' } });
console.log(`simulate (test mode): ${simulate.status}`);

await call('PATCH', `/orders/${orderId}/status`, { token: seller, body: { status: 'IN_TRANSIT' } });
await call('PATCH', `/orders/${orderId}/status`, { token: seller, body: { status: 'DELIVERED' } });

const raised = await call('POST', '/disputes', { token: buyer, body: { orderId, reason: 'Units not as described', description: 'Two of five crates had the wrong part.' } });
console.log(`dispute raised: ${raised.status}`);

const blocked = await call('POST', `/payments/${paymentId}/release`, { token: buyer, body: {} });
console.log(`buyer tries to release with a dispute open: ${blocked.status} ${blocked.body?.message}`);

const resolved = await call('PATCH', `/disputes/${raised.body.dispute.id}/resolve`, { token: admin, body: { outcome: 'RELEASE_TO_SELLER', resolution: 'Inspected photos, parts match the listing; release to seller.' } });
console.log(`admin resolves in the seller's favour: ${resolved.status}`);

const afterOrder = await call('GET', `/orders/${orderId}`, { token: buyer });
console.log(`order escrow after resolution: ${afterOrder.body?.order?.escrowStatus}`);

const releaseNow = await call('POST', `/payments/${paymentId}/release`, { token: buyer, body: {} });
console.log(`release after resolution: ${releaseNow.status} status=${releaseNow.body?.payment?.status || releaseNow.body?.message}`);
