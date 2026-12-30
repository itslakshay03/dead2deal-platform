import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const API = process.env.API_URL;
const res = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, portal: 'admin' }) });
const body = await res.json();
const token = body.accessToken || body.tokens?.accessToken || body.data?.accessToken;

const shoot = async (path, needle, file) => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 1150 });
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
  console.log(`[${file}] ${(await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '))).slice(0, 700)}`);
  console.log(`[${file}] errors=${errs.join(' || ') || 'none'}`);
  await p.screenshot({ path: `/downloads/${file}` });
  await b.close();
};

await shoot('/admin/analytics', 'Active listings', 'p8-admin-analytics.png');
await shoot('/admin/settings', 'Payments', 'p8-admin-settings.png');
