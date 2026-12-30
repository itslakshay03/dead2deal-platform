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
  if (!t) throw new Error(`login failed ${email}: ${r.status} ${JSON.stringify(r.body).slice(0, 120)}`);
  return t;
};

const seller = await login('rajesh@ksbsurplus.in', 'seller123');
const buyer = await login('priya@buildright.in', 'buyer123');
const admin = await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD, 'admin');

const list = await call('GET', '/products?limit=20&sort=price-asc');
const target = list.body.products.find((p) => p.seller?.id === 'seed-seller-ksb' && p.quantity > 2);
const placed = await call('POST', '/orders', { token: buyer, body: { inventoryItemId: target.id, quantity: 1, shippingAddress: 'Plot 14, Sector 62, Noida' } });
const orderId = placed.body?.order?.id;
console.log(`order: ${orderId}`);

const outsider = await call('POST', '/disputes', { token: seller, body: { orderId: 'not-a-real-order', reason: 'test' } });
console.log(`dispute on unknown order: ${outsider.status}`);

const noReason = await call('POST', '/disputes', { token: buyer, body: { orderId } });
console.log(`dispute with no reason: ${noReason.status} ${noReason.body?.message}`);

const raised = await call('POST', '/disputes', { token: buyer, body: { orderId, reason: 'Damaged on arrival', description: 'Two of the pads were cracked in the crate.' } });
console.log(`buyer raises: ${raised.status} status=${raised.body?.dispute?.status}`);
const disputeId = raised.body?.dispute?.id;

const twice = await call('POST', '/disputes', { token: seller, body: { orderId, reason: 'Buyer unresponsive' } });
console.log(`second open dispute on the same order: ${twice.status} ${twice.body?.message}`);

const adminList = await call('GET', '/disputes?status=OPEN', { token: admin });
console.log(`admin sees open disputes: ${adminList.body?.disputes?.length}`);

const nonAdminResolve = await call('PATCH', `/disputes/${disputeId}/resolve`, { token: buyer, body: { outcome: 'RELEASE_TO_SELLER', resolution: 'nope' } });
console.log(`buyer tries to resolve: ${nonAdminResolve.status}`);

const badOutcome = await call('PATCH', `/disputes/${disputeId}/resolve`, { token: admin, body: { outcome: 'KEEP_THE_MONEY', resolution: 'x' } });
console.log(`unknown outcome: ${badOutcome.status} ${badOutcome.body?.message}`);

const noNote = await call('PATCH', `/disputes/${disputeId}/resolve`, { token: admin, body: { outcome: 'REFUND_BUYER' } });
console.log(`resolve with no note: ${noNote.status} ${noNote.body?.message}`);

const resolved = await call('PATCH', `/disputes/${disputeId}/resolve`, { token: admin, body: { outcome: 'REFUND_BUYER', resolution: 'Refund approved: cracked units, buyer keeps the intact ones.' } });
console.log(`admin resolves: ${resolved.status} status=${resolved.body?.dispute?.status} outcome=${resolved.body?.dispute?.outcome}`);

const again = await call('PATCH', `/disputes/${disputeId}/resolve`, { token: admin, body: { outcome: 'RELEASE_TO_SELLER', resolution: 'changed my mind' } });
console.log(`second resolution: ${again.status} ${again.body?.message}`);

const order = await call('GET', `/orders/${orderId}`, { token: buyer });
console.log(`order after refund resolution: escrowStatus=${order.body?.order?.escrowStatus} status=${order.body?.order?.status}`);

const timeline = await call('GET', `/disputes?orderId=${orderId}`, { token: buyer });
console.log(`disputes on this order: ${timeline.body?.disputes?.length}, first status ${timeline.body?.disputes?.[0]?.status}`);
