import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const APP = 'http://127.0.0.1:4173';
const seed = JSON.parse(fs.readFileSync('/tmp/seed-pay.json', 'utf8'));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });

async function shoot({ token, refreshToken, path, file }) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 950 });
  await page.goto(APP + '/login', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate(([t, r]) => {
    localStorage.setItem('dead2deal_access_token', t);
    if (r) localStorage.setItem('dead2deal_refresh_token', r);
  }, [token, refreshToken]);
  await page.goto(APP + path, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise((res) => setTimeout(res, 6000));
  await page.screenshot({ path: file, fullPage: false });
  console.log(`== ${path} -> ${file}`);
  console.log((await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(0, 320));
  await ctx.close();
}

await shoot({ token: seed.buyerToken, refreshToken: seed.buyerRefresh, path: '/orders', file: '/downloads/orders-payments.png' });
await browser.close();
