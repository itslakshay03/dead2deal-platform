import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1100 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));

for (const [path, needle] of [['/terms', 'Terms of Service'], ['/faq', 'FAQ'], ['/about', 'About']]) {
  await p.goto(`${APP}${path}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 15; i += 1) {
    if (await p.evaluate((n) => new RegExp(n, 'i').test(document.body.innerText), needle).catch(() => false)) break;
    await new Promise((r) => setTimeout(r, 1200));
  }
  const meta = await p.evaluate(() => ({
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.getAttribute('content')?.slice(0, 90),
    h1: document.querySelector('h1')?.innerText,
    hasNotice: /Placeholder text, not the client/i.test(document.body.innerText),
  }));
  console.log(path, JSON.stringify(meta));
}

await p.goto(`${APP}/terms`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 15; i += 1) { if (await p.evaluate(() => /Placeholder text/.test(document.body.innerText)).catch(() => false)) break; await new Promise((r) => setTimeout(r, 1200)); }
await p.screenshot({ path: '/downloads/p8-terms-placeholder.png' });
console.log('errors:', errs.join(' || ') || 'none');
await b.close();
