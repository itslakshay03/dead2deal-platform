const API = process.env.API_URL || 'http://127.0.0.1:5163/api';
const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

const email = `verify-check-${Date.now()}@example.test`;
const reg = await call('POST', '/auth/register', { body: { email, password: 'VerifyPass123!', name: 'Verify Check', role: 'BUYER' } });
console.log(`register: ${reg.status}, emailVerification=${JSON.stringify(reg.body.emailVerification)}`);
const token = reg.body.accessToken;

const stateBefore = await call('GET', '/auth/email-verification', { token });
console.log(`state before confirming: ${stateBefore.status} ${JSON.stringify(stateBefore.body)}`);

const bogus = await call('POST', '/auth/verify-email', { body: { token: 'not.a.token' } });
console.log(`confirm with a bogus token: ${bogus.status} ${bogus.body.message}`);

const resend = await call('POST', '/auth/resend-verification', { token, body: {} });
console.log(`resend: ${resend.status} delivery=${JSON.stringify(resend.body.delivery)}`);

const anonymousResend = await call('POST', '/auth/resend-verification', { body: {} });
console.log(`resend without a session: ${anonymousResend.status}`);
