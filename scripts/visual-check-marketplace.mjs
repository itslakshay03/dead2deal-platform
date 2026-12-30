import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL || 'http://127.0.0.1:4212';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 180000 });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 950 });

await page.goto(`${APP}/marketplace`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 30; i += 1) {
  const ok = await page.evaluate(() => /Showing/.test(document.body.innerText));
  if (ok) break;
  await new Promise((r) => setTimeout(r, 2000));
}
const initial = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ');
console.log('initial:', initial.match(/Showing [^|]{0,40}/)?.[0]);

// Sort by price, lowest first, through the UI.
const selects = await page.$$('select');
let sorted = 'no sort control found';
if (selects.length) {
  const sortSel = await page.$('#sort-select');
  await sortSel.select('price-asc');
  await new Promise((r) => setTimeout(r, 3000));
  sorted = await page.evaluate(() => location.search);
  const prices = await page.evaluate(() =>
    Array.from(document.querySelectorAll('article')).slice(0, 6).map((a) => (a.innerText.match(/₹\s*([\d,]+)/) || [])[1] || '?'));
  console.log('after sort:', sorted, 'prices:', prices.join(','));
}

// A category filter from the sidebar, applied.
const boxes = await page.$$('input[type=checkbox]');
if (boxes.length) {
  await boxes[0].click();
  const applyBtn = await page.$$('button');
  for (const b of applyBtn) {
    const t = await page.evaluate((el) => el.innerText, b);
    if (/apply filters/i.test(t)) { await b.click(); break; }
  }
  await new Promise((r) => setTimeout(r, 3500));
}
const urlAfterFilter = await page.evaluate(() => location.search);
console.log('after filter:', urlAfterFilter);

// Reload: the view must come back the same.
await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 30; i += 1) {
  const ok = await page.evaluate(() => /Showing/.test(document.body.innerText));
  if (ok) break;
  await new Promise((r) => setTimeout(r, 2000));
}
const afterReload = await page.evaluate(() => ({ search: location.search, text: document.body.innerText.match(/Showing [^\n]{0,40}/)?.[0] }));
console.log('after reload:', JSON.stringify(afterReload));
await page.screenshot({ path: '/downloads/p8-marketplace.png', fullPage: false });
await browser.close();
