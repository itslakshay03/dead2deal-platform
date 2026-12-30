import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 900 });
await p.goto(`${APP}/marketplace?sort=price-asc`, { waitUntil: 'domcontentloaded', timeout: 90000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Page 1 of/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 2000)); }
const info = await p.evaluate(() => {
  const walk = Array.from(document.querySelectorAll('span'));
  const label = walk.find((s) => /^Page \d+ of \d+$/.test(s.innerText.trim()));
  if (!label) return null;
  const row = label.parentElement;
  row.scrollIntoView({ block: 'center' });
  const r = row.getBoundingClientRect();
  return { text: row.innerText.replace(/\n+/g, ' | '), y: Math.round(r.top), h: Math.round(r.height) };
});
console.log('pager row:', JSON.stringify(info));
await new Promise(r => setTimeout(r, 1200));
await p.screenshot({ path: '/downloads/p8-marketplace-pager.png' });
await b.close();
