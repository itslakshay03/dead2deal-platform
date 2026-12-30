import puppeteer from 'puppeteer-core';
const GOOD = process.env.APP_URL || 'http://127.0.0.1:4178';
const DEAD = 'http://127.0.0.1:4179';
const ONLY = (process.env.ONLY || 'all').split(',');
const want = (k) => ONLY.includes('all') || ONLY.includes(k);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 180000 });

async function shot({ base = GOOD, path, file, setup, wait = 3500 }) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 950 });
  await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
  if (setup) await page.evaluate(setup);
  if (setup) await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await new Promise((r) => setTimeout(r, wait));
  await page.screenshot({ path: file, fullPage: false });
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ');
  console.log(`== ${base}${path} -> ${file}`);
  console.log(text.slice(0, 420));
  await ctx.close();
}

if (want('login')) await shot({ path: '/login', file: '/downloads/p7-login.png' });
if (want('about')) await shot({ path: '/about', file: '/downloads/p7-about.png' });
if (want('mkt')) await shot({ path: '/marketplace', file: '/downloads/p7-marketplace.png', wait: 5000 });
if (want('dead')) await shot({ base: DEAD, path: '/marketplace', file: '/downloads/p7-marketplace-api-down.png', wait: 5000 });
if (want('sess')) await shot({ path: '/orders', file: '/downloads/p7-session-ended.png', setup: () => {
  localStorage.setItem('dead2deal_access_token', 'expired-token');
  localStorage.setItem('dead2deal_refresh_token', 'expired-refresh');
}, wait: 5000 });
await browser.close();
