import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1000 });
await p.goto(`${APP}/sellers/seed-seller-ganga`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Live Listings/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 1500)); }
const badge = await p.evaluate(() => {
  const el = Array.from(document.querySelectorAll('span')).find((s) => /Verification not completed/.test(s.innerText));
  if (!el) return null;
  const cs = getComputedStyle(el);
  return { text: el.innerText, background: cs.backgroundColor, color: cs.color };
});
console.log('badge:', JSON.stringify(badge));
await p.screenshot({ path: '/downloads/p8-storefront-unverified.png' });
await b.close();
