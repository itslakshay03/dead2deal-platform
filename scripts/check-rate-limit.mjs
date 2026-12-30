// Row 13: the money endpoints have their own ceiling, and it answers with a readable message.
const BASE = process.env.API_URL || 'http://127.0.0.1:5135/api';
const api = async (method, path, { body, token } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const stamp = Date.now();
const buyer = await api('POST', '/auth/register', { body: { email: `rl-${stamp}@example.test`, password: 'RatePass123!', name: 'Rate Test', role: 'BUYER' } });
const token = buyer.body?.accessToken;
const codes = [];
let limited = null;
for (let i = 0; i < 25; i += 1) {
  const res = await api('POST', '/payments/intent', { token, body: { orderId: 'does-not-exist' } });
  codes.push(res.status);
  if (res.status === 429 && !limited) limited = res.body?.message;
}
console.log('statuses:', codes.join(','));
console.log(limited ? `PASS | money endpoint limited after ${codes.indexOf(429)} requests: "${limited}"` : 'FAIL | no 429 from the money endpoint');
