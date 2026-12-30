const API = process.env.API_URL || 'http://127.0.0.1:5155/api';
const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};
const login = async (email, password) => {
  const r = await call('POST', '/auth/login', { body: { email, password } });
  const token = r.body?.accessToken || r.body?.tokens?.accessToken || r.body?.data?.accessToken;
  if (!token) throw new Error(`login failed ${email}: ${r.status}`);
  return token;
};

const buyer = await login('priya@buildright.in', 'buyer123');
const products = await call('GET', '/products?limit=3');
const item = products.body.products[0];

const before = await call('GET', '/commerce/wishlist', { token: buyer });
console.log(`wishlist before: ${(before.body.items || []).length} items`);

const added = await call('PUT', '/commerce/wishlist/items', { token: buyer, body: { inventoryItemId: item.id } });
console.log(`save heart: ${added.status}`);

const after = await call('GET', '/commerce/wishlist', { token: buyer });
const ids = (after.body.items || []).map((i) => i.id || i.inventoryItemId);
console.log(`wishlist after save: ${ids.length} items, contains listing: ${ids.includes(item.id)}`);

const removed = await call('DELETE', `/commerce/wishlist/items/${item.id}`, { token: buyer });
const final = await call('GET', '/commerce/wishlist', { token: buyer });
const finalIds = (final.body.items || []).map((i) => i.id || i.inventoryItemId);
console.log(`unsave heart: ${removed.status}; wishlist now ${finalIds.length} items, still contains: ${finalIds.includes(item.id)}`);
