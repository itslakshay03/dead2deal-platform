import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const APP = process.env.APP_URL || 'http://127.0.0.1:4173';
const seed = JSON.parse(fs.readFileSync('/tmp/seed-verify.json', 'utf8'));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 180000 });

async function shoot({ token, refreshToken, path, file, waitFor }) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 950 });
  await page.goto(APP + '/login', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.evaluate(([t, r]) => {
    localStorage.setItem('dead2deal_access_token', t);
    if (r) localStorage.setItem('dead2deal_refresh_token', r);
  }, [token, refreshToken]);
  await page.goto(APP + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
  try { await page.waitForFunction((sel) => document.body.innerText.includes(sel), { timeout: 60000 }, waitFor); } catch { /* fall through and shoot what is there */ }
  await new Promise((res) => setTimeout(res, 3000));
  await page.screenshot({ path: file, fullPage: false });
  console.log(`== ${path} -> ${file}`);
  console.log((await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(0, 300));
  await ctx.close();
}

await shoot({ token: seed.sellerToken, refreshToken: seed.sellerRefresh, path: '/settings', file: '/downloads/seller-verification.png', waitFor: 'Business verification' });
await shoot({ token: seed.buyerToken, refreshToken: seed.buyerRefresh, path: '/orders', file: '/downloads/buyer-nav.png', waitFor: 'Your orders' });
await shoot({ token: seed.adminToken, refreshToken: seed.adminRefresh, path: '/admin', file: '/downloads/admin-overview.png', waitFor: 'Platform overview' });
await shoot({ token: seed.adminToken, refreshToken: seed.adminRefresh, path: '/admin/users', file: '/downloads/admin-users.png', waitFor: 'Accounts' });
await shoot({ token: seed.adminToken, refreshToken: seed.adminRefresh, path: '/admin/disputes', file: '/downloads/admin-disputes.png', waitFor: 'Disputes' });
await browser.close();
