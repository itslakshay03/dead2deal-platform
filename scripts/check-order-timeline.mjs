const API = process.env.API_URL || 'http://127.0.0.1:5154/api';

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
}

const login = async (email, password) => {
  const res = await call('POST', '/auth/login', { body: { email, password } });
  const token = res.body?.accessToken || res.body?.tokens?.accessToken || res.body?.data?.accessToken;
  if (!token) throw new Error(`login failed for ${email}: ${res.status} ${JSON.stringify(res.body).slice(0, 200)}`);
  return token;
};

const seller = await login('rajesh@ksbsurplus.in', 'seller123');
const buyer = await login('priya@buildright.in', 'buyer123');

const list = await call('GET', '/products?limit=20&sort=price-asc');
const target = (list.body.products || []).find((p) => p.seller?.id === 'seed-seller-ksb' && p.quantity > 2);
if (!target) throw new Error('no KSB listing with stock to order');
console.log(`listing: ${target.title} (${target.quantity} available)`);

const placed = await call('POST', '/orders', {
  token: buyer,
  body: { inventoryItemId: target.id, quantity: 2, shippingAddress: 'Plot 14, Sector 62, Noida, Uttar Pradesh 201301' },
});
console.log(`order placed: ${placed.status} ${placed.body?.order?.id || JSON.stringify(placed.body).slice(0, 160)}`);
const orderId = placed.body?.order?.id;
if (!orderId) process.exit(1);

const transit = await call('PATCH', `/orders/${orderId}/status`, {
  token: seller,
  body: { status: 'IN_TRANSIT', carrier: 'Blue Dart', trackingNumber: 'BD8842190' },
});
console.log(`in transit: ${transit.status} ${transit.body?.order?.status}`);

const delivered = await call('PATCH', `/orders/${orderId}/status`, { token: seller, body: { status: 'DELIVERED' } });
console.log(`delivered: ${delivered.status} ${delivered.body?.order?.status}`);

const completed = await call('PATCH', `/orders/${orderId}/status`, { token: buyer, body: { status: 'COMPLETED' } });
console.log(`completed: ${completed.status} ${completed.body?.order?.status}`);

const detail = await call('GET', `/orders/${orderId}`, { token: buyer });
const events = detail.body?.order?.statusEvents || [];
console.log(`timeline (${events.length} events):`);
for (const e of events) {
  console.log(`  ${new Date(e.createdAt).toISOString()} ${e.status} by ${e.actorRole || '-'}${e.note ? ` | ${e.note}` : ''}`);
}

// Notifications: the seller should have one for the order, and marking it read must stick.
const notes = await call('GET', '/notifications', { token: seller });
const first = (notes.body.notifications || [])[0];
console.log(`seller notifications: ${notes.body.notifications?.length ?? 0}, first: ${first?.title} read=${first?.isRead}`);
if (first) {
  await call('PATCH', `/notifications/${first.id}/read`, { token: seller });
  const after = await call('GET', '/notifications', { token: seller });
  const again = (after.body.notifications || []).find((n) => n.id === first.id);
  console.log(`after mark-read and a fresh fetch: read=${again?.isRead} unreadCount=${after.body.unreadCount}`);
}
