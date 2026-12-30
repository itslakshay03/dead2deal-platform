import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const APP = process.env.APP_URL || 'http://127.0.0.1:4173';
const seed = JSON.parse(fs.readFileSync('/tmp/seed-verify.json', 'utf8'));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 180000 });
async function shoot({ path, file, waitFor }) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 950 });
  await page.goto(APP + '/login', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.evaluate(([t, r]) => {
    localStorage.setItem('dead2deal_access_token', t);
    if (r) localStorage.setItem('dead2deal_refresh_token', r);
  }, [seed.adminToken, seed.adminRefresh]);
  await page.goto(APP + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
  try { await page.waitForFunction((sel) => document.body.innerText.includes(sel), { timeout: 60000 }, waitFor); } catch { /* shoot what is there */ }
  await new Promise((res) => setTimeout(res, 2000));
  await page.screenshot({ path: file, fullPage: false });
  console.log(`== ${path} -> ${file}`);
  await ctx.close();
}
await shoot({ path: '/admin/rfqs', file: '/downloads/admin-rfqs.png', waitFor: 'Requests for Quotation' });
await shoot({ path: '/admin/notifications', file: '/downloads/admin-notifications.png', waitFor: 'Notifications' });
await shoot({ path: '/admin/analytics', file: '/downloads/admin-analytics.png', waitFor: 'analytics' });
await shoot({ path: '/admin/settings', file: '/downloads/admin-settings.png', waitFor: 'settings' });
await browser.close();
