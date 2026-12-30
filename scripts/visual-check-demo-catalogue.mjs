import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1180 });
const settle = async (needle = /Showing/) => {
  for (let i = 0; i < 25; i += 1) {
    const text = await p.evaluate(() => document.body.innerText);
    if (/Showing [1-9]/.test(text) || /No listings/.test(text)) return;
    await new Promise(r => setTimeout(r, 1500));
  }
};
const cards = () => p.evaluate(() => Array.from(document.querySelectorAll('article')).slice(0, 6).map((a) => a.innerText.split('\n').filter(Boolean).slice(1, 3).join(' | ')));

await p.goto(`${APP}/marketplace`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await settle();
console.log('count line:', await p.evaluate(() => (document.body.innerText.match(/Showing[^\n]*/) || [])[0]));
console.log('cards:', (await cards()).join(' // '));
await p.screenshot({ path: '/downloads/p8-demo-marketplace.png' });

await p.goto(`${APP}/marketplace?category=Chemicals+%26+Polymers`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await settle();
await new Promise(r => setTimeout(r, 2500));
console.log('filtered count:', await p.evaluate(() => (document.body.innerText.match(/Showing[^\n]*/) || [])[0]));
console.log('filtered cards:', (await cards()).join(' // '));
await p.screenshot({ path: '/downloads/p8-demo-category.png' });
await b.close();
