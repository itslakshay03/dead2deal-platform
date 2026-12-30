import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 2400 });
await p.goto(`${APP}/marketplace?sort=price-asc`, { waitUntil: 'domcontentloaded', timeout: 90000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Page 1 of/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 2000)); }
const cats = await p.evaluate(() => (document.body.innerText.match(/Industrial Machinery[^\n]*/g) || []).slice(0, 2));
console.log('category label:', cats.join(' // '));
await new Promise(r => setTimeout(r, 1200));
await p.screenshot({ path: '/downloads/p8-marketplace-pagination.png' });
console.log('label at bottom:', await p.evaluate(() => (document.body.innerText.match(/Page \d+ of \d+/) || [])[0]));
await b.close();
