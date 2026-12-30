import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const API = process.env.API_URL;

// Get an admin token directly, then put it where the app keeps it: this checks the page, not
// the login form (which is verified separately).
const res = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, portal: 'admin' }),
});
const body = await res.json();
const token = body.accessToken || body.tokens?.accessToken || body.data?.accessToken;
if (!token) throw new Error(`admin token failed: ${res.status} ${JSON.stringify(body).slice(0, 120)}`);

const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1100 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));

await p.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.evaluate((t) => localStorage.setItem('dead2deal_access_token', t), token);
await p.goto(`${APP}/admin/disputes`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 25; i += 1) { if (await p.evaluate(() => /Disputes/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
await new Promise(r => setTimeout(r, 3000));
console.log('path:', await p.evaluate(() => location.pathname));
console.log('text:', (await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '))).slice(0, 650));
await p.screenshot({ path: '/downloads/p8-admin-disputes.png' });
console.log('errors:', errs.join(' || ') || 'none');
await b.close();
