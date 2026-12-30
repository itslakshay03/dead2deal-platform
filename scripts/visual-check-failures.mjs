import puppeteer from 'puppeteer-core';
const APP = 'http://127.0.0.1:4173';
const DEAD = 'http://127.0.0.1:4175';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 180000 });

async function shot(url, file, setup) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 950 });
  await page.goto(APP + '/login', { waitUntil: 'domcontentloaded', timeout: 90000 });
  if (setup) await page.evaluate(setup);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await new Promise((r) => setTimeout(r, 4000));
  await page.screenshot({ path: file, fullPage: false });
  console.log(`== ${url} -> ${file}`);
  console.log((await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(0, 320));
  await ctx.close();
}

// 1. A session that no longer works must land somewhere readable, not a blank screen.
await shot(APP + '/orders', '/downloads/fail-expired-session.png', () => {
  localStorage.setItem('dead2deal_access_token', 'expired-or-garbage');
  localStorage.setItem('dead2deal_refresh_token', 'garbage-refresh');
});

// 2. An API that is not there at all: the app should say so, not crash.
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.setViewport({ width: 1440, height: 950 });
await page.goto(DEAD + '/marketplace', { waitUntil: 'domcontentloaded', timeout: 90000 });
await new Promise((r) => setTimeout(r, 5000));
await page.screenshot({ path: '/downloads/fail-api-down.png', fullPage: false });
console.log('== dead API marketplace -> /downloads/fail-api-down.png');
console.log((await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(0, 320));
await ctx.close();
await browser.close();
