import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const API = process.env.API_URL;
const reg = await (await fetch(`${API}/auth/register`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: `banner-${Date.now()}@d2d-test.local`, password: 'BannerPass123!', name: 'Banner Check', role: 'BUYER' }),
})).json();
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 120000 });
const errs = [];

async function shot(label, token, intercept, file) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 1440, height: 900 });
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  if (intercept) {
    // Render-only check: this answers the state call as if SMTP were configured, because no mail
    // server exists in this sandbox. Nothing else about the page is faked.
    await p.setRequestInterception(true);
    p.on('request', (req) => {
      if (req.url().includes('/auth/email-verification')) {
        const cors = {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'authorization,content-type',
          'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
        };
        if (req.method() === 'OPTIONS') req.respond({ status: 204, headers: cors, body: '' });
        else req.respond({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ success: true, verified: false, mailConfigured: true }) });
      } else req.continue();
    });
  }
  await p.goto(`${APP}/login`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.evaluate((t) => localStorage.setItem('dead2deal_access_token', t), token);
  await p.goto(`${APP}/marketplace`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await new Promise((r) => setTimeout(r, 6000));
  const regions = await p.evaluate(() => Array.from(document.querySelectorAll('[role="status"]')).map((n) => n.innerText.replace(/\n+/g, ' | ')).join(' || '));
  console.log(`${label}: ${regions || '(no banner)'}`);
  if (file) await p.screenshot({ path: file });
  await ctx.close();
}

await shot('real API, unverified account (mail not configured)', reg.accessToken, false, null);
await shot('state call answered as mailConfigured:true', reg.accessToken, true, '/downloads/p8-email-banner.png');
const priya = await (await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'priya@buildright.in', password: 'buyer123' }) })).json();
await shot('confirmed-path check with priya (also unverified in demo data)', priya.accessToken, false, null);
console.log('errors:', errs.join(' || ') || 'none');
await b.close();
