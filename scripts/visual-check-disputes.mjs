import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const ORDER = process.env.ORDER_ID;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1100 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));

// Buyer sees the open dispute on the order.
await p.goto(`${APP}/login`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => document.querySelectorAll('input').length >= 2)) break; await new Promise(r => setTimeout(r, 1500)); }
const inputs = await p.$$('input');
await inputs[0].click({ clickCount: 3 }); await inputs[0].type('priya@buildright.in');
await inputs[1].click({ clickCount: 3 }); await inputs[1].type('buyer123');
for (const btn of await p.$$('button')) { const t = await p.evaluate(el => el.innerText, btn); if (/log ?in|sign in/i.test(t)) { await btn.click(); break; } }
await new Promise(r => setTimeout(r, 7000));
await p.goto(`${APP}/orders/${ORDER}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Disputes/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
console.log('buyer order page:', (await p.evaluate(() => (document.body.innerText.match(/Disputes[\s\S]{0,260}/) || [''])[0])).replace(/\n+/g, ' | '));
await p.screenshot({ path: '/downloads/p8-order-dispute.png' });
await b.close();

// Admin resolves it through the UI.
const b2 = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const a = await b2.newPage();
await a.setViewport({ width: 1440, height: 1100 });
a.on('pageerror', (e) => errs.push('admin: ' + String(e).slice(0, 140)));
await a.goto(`${APP}/admin-login`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await a.evaluate(() => document.querySelectorAll('input').length >= 2)) break; await new Promise(r => setTimeout(r, 1500)); }
const ai = await a.$$('input');
await ai[0].click({ clickCount: 3 }); await ai[0].type(process.env.ADMIN_EMAIL);
await ai[1].click({ clickCount: 3 }); await ai[1].type(process.env.ADMIN_PASSWORD);
for (const btn of await a.$$('button')) { const t = await a.evaluate(el => el.innerText, btn); if (/sign ?in|log ?in/i.test(t)) { await btn.click(); break; } }
await new Promise(r => setTimeout(r, 8000));
console.log('admin landed on:', await a.evaluate(() => location.pathname));
await a.goto(`${APP}/admin/disputes`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await a.evaluate(() => /Disputes/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
console.log('admin disputes:', (await a.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '))).slice(0, 500));
await a.screenshot({ path: '/downloads/p8-admin-disputes.png' });
console.log('errors:', errs.join(' || ') || 'none');
await b2.close();
