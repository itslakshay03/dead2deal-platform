import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const APP = process.env.APP_URL || 'http://127.0.0.1:4202';
const API = process.env.API_URL || 'http://127.0.0.1:5131/api';
const seed = JSON.parse(fs.readFileSync('/tmp/seed-verify.json', 'utf8'));
const products = (await (await fetch(`${API}/products?limit=1`)).json()).products || [];
const productId = products[0]?.id;

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 180000 });

async function shoot(path, file, token, refresh) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.goto(APP + '/login', { waitUntil: 'domcontentloaded', timeout: 90000 });
  if (token) {
    await page.evaluate(([t, r]) => {
      localStorage.setItem('dead2deal_access_token', t);
      if (r) localStorage.setItem('dead2deal_refresh_token', r);
    }, [token, refresh]);
  }
  await page.goto(APP + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await new Promise((r) => setTimeout(r, 4000));
  const overflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }));
  await page.screenshot({ path: file, fullPage: false });
  console.log(`== ${path} -> ${file} | width ${overflow.scrollW}/${overflow.clientW}${overflow.scrollW > overflow.clientW + 2 ? ' | HORIZONTAL OVERFLOW' : ''}`);
  await ctx.close();
}

await shoot('/marketplace', '/downloads/m-marketplace.png');
if (productId) await shoot(`/marketplace/${productId}`, '/downloads/m-product.png');
await shoot('/login', '/downloads/m-login.png');
await shoot('/orders', '/downloads/m-buyer-orders.png', seed.buyerToken, seed.buyerRefresh);
await shoot('/admin', '/downloads/m-admin.png', seed.adminToken, seed.adminRefresh);
await browser.close();
