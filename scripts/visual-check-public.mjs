import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL || 'http://127.0.0.1:4173';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 180000 });
async function shot(path, file, waitFor) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 950 });
  await page.goto(APP + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
  try { await page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 45000 }, waitFor); } catch { /* shoot what is there */ }
  await new Promise((r) => setTimeout(r, 3000));
  await page.screenshot({ path: file, fullPage: false });
  console.log(`== ${path} -> ${file}`);
  console.log((await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(0, 300));
  await ctx.close();
}
await shot('/login', '/downloads/login-real-stats.png', 'Sign in');
await shot('/about', '/downloads/about-real-stats.png', 'About');
await browser.close();
