import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1000 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));

await p.goto(`${APP}/login`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => document.querySelectorAll('input').length >= 2)) break; await new Promise(r => setTimeout(r, 1500)); }
const inputs = await p.$$('input');
await inputs[0].click({ clickCount: 3 }); await inputs[0].type('priya@buildright.in');
await inputs[1].click({ clickCount: 3 }); await inputs[1].type('buyer123');
for (const btn of await p.$$('button')) { const t = await p.evaluate(el => el.innerText, btn); if (/log ?in|sign in/i.test(t)) { await btn.click(); break; } }
await new Promise(r => setTimeout(r, 7000));

await p.goto(`${APP}/marketplace`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Showing [1-9]/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }

const before = await p.evaluate(() => Array.from(document.querySelectorAll('button[aria-label="Save to Wishlist"]')).length);
const saveBtn = await p.$('button[aria-label="Save to Wishlist"]');
if (!saveBtn) throw new Error('no wishlist button found');
const cardTitle = await p.evaluate((el) => el.closest('article')?.innerText.split('\n').filter(Boolean)[2] || 'unknown', saveBtn);
await saveBtn.click();
await new Promise(r => setTimeout(r, 2500));
console.log(`clicked heart on: ${cardTitle}`);
console.log(`buttons still saying "Save to Wishlist" before/after: ${before} -> ${await p.evaluate(() => Array.from(document.querySelectorAll('button[aria-label="Save to Wishlist"]')).length)}`);

await p.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Showing [1-9]/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
const savedCount = await p.evaluate(() => Array.from(document.querySelectorAll('button[title="Saved in Wishlist"]')).length);
console.log(`after reload, cards showing "Saved in Wishlist": ${savedCount}`);

await p.goto(`${APP}/wishlist`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await new Promise(r => setTimeout(r, 6000));
const wishText = await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 500));
console.log('wishlist page:', wishText);
console.log('errors:', errs.join(' || ') || 'none');
await p.screenshot({ path: '/downloads/p8-wishlist.png' });
await b.close();
