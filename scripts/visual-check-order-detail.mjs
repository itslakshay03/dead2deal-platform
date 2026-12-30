import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const ORDER = process.env.ORDER_ID;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1150 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));

await p.goto(`${APP}/login`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => document.querySelectorAll('input').length >= 2)) break; await new Promise(r => setTimeout(r, 1500)); }
const inputs = await p.$$('input');
await inputs[0].click({ clickCount: 3 });
await inputs[0].type('priya@buildright.in');
await inputs[1].click({ clickCount: 3 });
await inputs[1].type('buyer123');
const buttons = await p.$$('button');
for (const btn of buttons) { const t = await p.evaluate(el => el.innerText, btn); if (/log ?in|sign in/i.test(t)) { await btn.click(); break; } }
await new Promise(r => setTimeout(r, 8000));
console.log('after login url:', await p.evaluate(() => location.pathname));

await p.goto(`${APP}/orders/${ORDER}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /What happened/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
const text = await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '));
console.log('order page:', text.slice(0, 900));
console.log('errors:', errs.join(' || ') || 'none');
await p.screenshot({ path: '/downloads/p8-order-detail.png' });
await b.close();
