import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1000 });
await p.goto(`${process.env.APP_URL}/sellers/seed-seller-ksb`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Reviews/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
const box = await p.evaluate(() => { const el = Array.from(document.querySelectorAll('div')).find((d) => /Live Listings/.test(d.innerText) && /Completion Rate/.test(d.innerText)); return el ? Math.round(el.getBoundingClientRect().height) : null; });
console.log('stats block height:', box);
await p.screenshot({ path: '/downloads/p8-storefront-reviews.png' });
await b.close();
