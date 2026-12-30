import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:5055/api';
const APP = 'http://127.0.0.1:4173';
const seed = JSON.parse(fs.readFileSync('/tmp/seed.json', 'utf8'));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

async function shoot({ token, refreshToken, path, file }) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 1000 });
  await page.goto(APP + '/login', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate(([t, r]) => {
    localStorage.setItem('dead2deal_access_token', t);
    if (r) localStorage.setItem('dead2deal_refresh_token', r);
  }, [token, refreshToken]);
  await page.goto(APP + path, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise((res) => setTimeout(res, 5000));
  await page.screenshot({ path: file, fullPage: false });
  const text = await page.evaluate(() => document.body.innerText.slice(0, 400));
  console.log(`== ${path} -> ${file}`);
  console.log(text.replace(/\n+/g, ' | ').slice(0, 300));
  await ctx.close();
}

await shoot({ token: seed.sellerToken, refreshToken: seed.sellerRefresh, path: '/offers', file: '/downloads/offers-list.png' });
await shoot({ token: seed.sellerToken, refreshToken: seed.sellerRefresh, path: `/offers/${seed.offerId}`, file: '/downloads/offer-detail.png' });
await shoot({ token: seed.buyerToken, refreshToken: seed.buyerRefresh, path: `/offers/rfq/new/${seed.itemId}`, file: '/downloads/create-rfq.png' });

await browser.close();
