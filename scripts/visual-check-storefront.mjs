import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1100 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));

await p.goto(`${APP}/sellers/seed-seller-ganga`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Live Listings|Verification/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
const verifiedPage = await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 900));
console.log('unverified seller page:', verifiedPage);
await p.screenshot({ path: '/downloads/p8-storefront-unverified.png' });

await p.goto(`${APP}/sellers/seed-seller-ksb`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Live Listings/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
console.log('verified seller page:', await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 700)));
await p.screenshot({ path: '/downloads/p8-storefront-verified.png' });

await p.goto(`${APP}/sellers/does-not-exist`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await new Promise(r => setTimeout(r, 6000));
console.log('missing seller:', await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 300)));
console.log('page errors:', errs.join(' || ') || 'none');
await b.close();
