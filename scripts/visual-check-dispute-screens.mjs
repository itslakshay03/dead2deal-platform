import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const API = process.env.API_URL;
const ORDER = process.env.ORDER_ID;

const tokenFor = async (email, password, portal) => {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, ...(portal ? { portal } : {}) }),
  });
  const body = await res.json();
  const t = body.accessToken || body.tokens?.accessToken || body.data?.accessToken;
  if (!t) throw new Error(`token failed for ${email}: ${res.status} ${JSON.stringify(body).slice(0, 120)}`);
  return t;
};

const shoot = async (token, path, needle, file) => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 1100 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.evaluate((t) => localStorage.setItem('dead2deal_access_token', t), token);
  await p.goto(`${APP}${path}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 20; i += 1) {
    const ok = await p.evaluate((n) => new RegExp(n).test(document.body.innerText), needle).catch(() => false);
    if (ok) break;
    await new Promise((r) => setTimeout(r, 1500));
  }
  await new Promise((r) => setTimeout(r, 2500));
  const text = await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '));
  console.log(`[${file}] path=${await p.evaluate(() => location.pathname)} errors=${errs.join(' || ') || 'none'}`);
  console.log(`[${file}] ${text.slice(0, 700)}`);
  await p.screenshot({ path: `/downloads/${file}` });
  await b.close();
};

const buyer = await tokenFor('priya@buildright.in', 'buyer123');
await shoot(buyer, `/orders/${ORDER}`, 'Disputes', 'p8-order-dispute.png');

const admin = await tokenFor(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD, 'admin');
await shoot(admin, '/admin/disputes', 'Disputes', 'p8-admin-disputes.png');
