import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1000 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
await p.goto(`${APP}/forgot-password`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => document.querySelectorAll('input').length >= 1)) break; await new Promise(r => setTimeout(r, 1200)); }
const input = await p.$('input');
await input.click({ clickCount: 3 });
await input.type(process.env.RESET_EMAIL || 'priya@buildright.in');
for (const btn of await p.$$('button')) { const t = await p.evaluate(el => el.innerText, btn); if (/send|reset/i.test(t)) { await btn.click(); break; } }
for (let i = 0; i < 15; i += 1) { if (await p.evaluate(() => /Request recorded|Check your inbox/.test(document.body.innerText)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1200)); }
await new Promise(r => setTimeout(r, 1200));
console.log('page:', (await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '))).slice(0, 600));
console.log('errors:', errs.join(' || ') || 'none');
await p.screenshot({ path: '/downloads/p8-forgot-password.png' });
await b.close();
