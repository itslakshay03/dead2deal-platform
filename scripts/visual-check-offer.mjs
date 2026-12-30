import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const APP = process.env.APP_URL || 'http://127.0.0.1:4199';
const API = process.env.API_URL || 'http://127.0.0.1:5128/api';
const seed = JSON.parse(fs.readFileSync('/tmp/seed-verify.json', 'utf8'));

const productsRes = await fetch(`${API}/products?limit=5`);
const products = (await productsRes.json()).products || [];
const product = products[0];
console.log('listing:', product?.id, product?.title);

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 180000 });
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.setViewport({ width: 1440, height: 950 });
await page.goto(APP + '/login', { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.evaluate(([t, r]) => {
  localStorage.setItem('dead2deal_access_token', t);
  localStorage.setItem('dead2deal_refresh_token', r);
}, [seed.buyerToken, seed.buyerRefresh]);
await page.goto(`${APP}/marketplace/${product.id}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForSelector('#make-offer-primary-btn', { timeout: 45000 });
await page.click('#make-offer-primary-btn');
await new Promise((r) => setTimeout(r, 1200));
await page.evaluate(() => { document.querySelector('#offer-quantity').value = ''; });
await page.type('#offer-quantity', '1');
await page.type('#offer-price', '450');
await page.type('#offer-company', 'Anita Trading Co');
await page.click('#offer-submit-btn');
await new Promise((r) => setTimeout(r, 4000));
await page.screenshot({ path: '/downloads/p7-offer-sent.png', fullPage: false });
const text = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ');
console.log('page:', text.slice(0, 400));
await browser.close();

// Did the seller actually receive it?
const rfqRes = await fetch(`${API}/rfqs?limit=20`, { headers: { Authorization: `Bearer ${seed.buyerToken}` } });
const rfqBody = await rfqRes.json();
const mine = (rfqBody.rfqs || rfqBody.items || []).find((r) => r.inventoryItemId === product.id);
console.log(mine ? `PASS | the platform recorded RFQ ${mine.id} for this listing, status ${mine.status}` : 'FAIL | no RFQ reached the platform');
