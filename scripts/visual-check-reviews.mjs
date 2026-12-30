import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const ORDER = process.env.ORDER_ID;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1150 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));

await p.goto(`${APP}/login`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => document.querySelectorAll('input').length >= 2)) break; await new Promise(r => setTimeout(r, 1500)); }
const inputs = await p.$$('input');
await inputs[0].click({ clickCount: 3 }); await inputs[0].type('priya@buildright.in');
await inputs[1].click({ clickCount: 3 }); await inputs[1].type('buyer123');
for (const btn of await p.$$('button')) { const t = await p.evaluate(el => el.innerText, btn); if (/log ?in|sign in/i.test(t)) { await btn.click(); break; } }
await new Promise(r => setTimeout(r, 7000));

// A completed order nobody has reviewed: the form must be there.
await p.goto(`${APP}/orders/${ORDER}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Your review/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
console.log('review block:', (await p.evaluate(() => (document.body.innerText.match(/Your review[\s\S]{0,220}/) || [''])[0])).replace(/\n+/g, ' | '));
await p.screenshot({ path: '/downloads/p8-review-form.png' });

// Rate it through the UI.
for (const btn of await p.$$('button[aria-label^="Rate "]')) {
  const label = await p.evaluate(el => el.getAttribute('aria-label'), btn);
  if (label === 'Rate 5 out of 5') { await btn.click(); break; }
}
const area = await p.$('textarea');
if (area) await area.type('Delivered on time, crate was intact.');
for (const btn of await p.$$('button')) { const t = await p.evaluate(el => el.innerText, btn); if (/submit review/i.test(t)) { await btn.click(); break; } }
await new Promise(r => setTimeout(r, 4000));
console.log('after submit:', (await p.evaluate(() => (document.body.innerText.match(/You rated this order[^\n]*/) || ['none'])[0])));

// The storefront must show the recorded rating and the review text.
await p.goto(`${APP}/sellers/seed-seller-ksb`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Reviews/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
console.log('storefront:', (await p.evaluate(() => (document.body.innerText.match(/Reviews[\s\S]{0,320}/) || [''])[0])).replace(/\n+/g, ' | '));
await p.screenshot({ path: '/downloads/p8-storefront-reviews.png' });
console.log('errors:', errs.join(' || ') || 'none');
await b.close();
