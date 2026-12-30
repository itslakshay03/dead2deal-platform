const API = process.env.API_URL || 'http://127.0.0.1:5161/api';
const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

const EMAIL = process.env.RESET_EMAIL || 'priya@buildright.in';
const OLD = 'buyer123';
const NEW = 'buyer-reset-2026!';

const login = async (password) => call('POST', '/auth/login', { body: { email: EMAIL, password } });

const before = await login(OLD);
console.log(`login with the old password before the reset: ${before.status}`);

const request = await call('POST', '/auth/forgot-password', { body: { email: EMAIL } });
console.log(`forgot-password: ${request.status} message="${request.body.message}"`);
console.log(`delivery: ${JSON.stringify(request.body.delivery)}`);

const unknown = await call('POST', '/auth/forgot-password', { body: { email: 'nobody-here@example.test' } });
console.log(`unknown address returns the same shape: ${unknown.status} delivery.configured=${unknown.body.delivery?.configured}`);

const badToken = await call('POST', '/auth/reset-password', { body: { token: 'not-a-real-token', password: NEW } });
console.log(`reset with a bogus token: ${badToken.status} ${badToken.body.message}`);

const weak = await call('POST', '/auth/reset-password', { body: { token: 'x', password: 'short' } });
console.log(`reset with a weak password: ${weak.status} ${weak.body.message || ''}`.trim());
