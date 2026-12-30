import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const API = process.env.API_URL;
const res = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, portal: 'admin' }) });
const body = await res.json();
const token = body.accessToken || body.tokens?.accessToken || body.data?.accessToken;

const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1100 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
await p.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.evaluate((t) => localStorage.setItem('dead2deal_access_token', t), token);
await p.goto(`${APP}/admin/disputes`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Record resolution/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }

const select = await p.$('select');
await select.select('REFUND_BUYER');
const area = await p.$('textarea');
await area.click();
await area.type('Photos show the wrong part numbers on two crates. Refund approved for those two, buyer keeps the rest.');
for (const btn of await p.$$('button')) { const t = await p.evaluate(el => el.innerText, btn); if (/record resolution/i.test(t)) { await btn.click(); break; } }
await new Promise(r => setTimeout(r, 5000));
console.log('after resolve:', (await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '))).slice(0, 520));
await p.screenshot({ path: '/downloads/p8-admin-disputes-resolved.png' });
console.log('errors:', errs.join(' || ') || 'none');
await b.close();
