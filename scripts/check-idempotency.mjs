// Row 7: the same Idempotency-Key sent twice must produce one record and the original response.
const BASE = process.env.API_URL || 'http://127.0.0.1:5141/api';
const call = async (method, path, { body, token, key } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  if (key) headers['Idempotency-Key'] = key;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, replay: r.headers.get('Idempotent-Replay'), body: await r.json().catch(() => ({})) };
};
const stamp = Date.now();
const seller = await call('POST', '/auth/register', { body: { email: `idem-${stamp}@example.test`, password: 'IdemPass123!', name: 'Idem Seller', role: 'SELLER' } });
const token = seller.body?.accessToken;
const key = `listing-${stamp}`;
const listing = { title: 'Idempotency test lot', category: 'Industrial Machinery', condition: 'NEW_UNUSED', quantity: 3, unitPrice: 500 };

const first = await call('POST', '/inventory', { token, key, body: listing });
const second = await call('POST', '/inventory', { token, key, body: listing });
const id1 = first.body?.item?.id || first.body?.inventoryItem?.id;
const id2 = second.body?.item?.id || second.body?.inventoryItem?.id;
console.log(`first: ${first.status} id ${id1}`);
console.log(`second: ${second.status} id ${id2} replay-header ${second.replay}`);

const list = await call('GET', '/inventory?limit=100', { token });
const created = (list.body?.items || []).filter((i) => (i.title || i.productName) === 'Idempotency test lot');
console.log('listings with that title:', created.length);
const pass = first.status === 201 && second.status === 201 && id1 && id1 === id2 && created.length === 1;
console.log(pass ? 'PASS | the retry returned the original response and created nothing new' : 'FAIL | the retry created a second record or returned something else');
