import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1000 });
const ids = () => p.evaluate(() => Array.from(document.querySelectorAll('article')).map((a) => a.innerText.split('\n').filter(Boolean).slice(0, 3).join(' | ')).slice(0, 3));
await p.goto(`${APP}/marketplace?sort=price-asc`, { waitUntil: 'domcontentloaded', timeout: 90000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Page 1 of/.test(document.body.innerText))) break; await new Promise(r => setTimeout(r, 2000)); }
console.log('page1 rows:', (await ids()).join(' / '));
console.log('page1 label:', await p.evaluate(() => (document.body.innerText.match(/Page \d+ of \d+/) || [])[0]));
const btns = await p.$$('button');
for (const btn of btns) { const t = await p.evaluate(el => el.innerText, btn); if (/^Next$/i.test(t.trim())) { await btn.click(); break; } }
await new Promise(r => setTimeout(r, 5000));
console.log('after next url:', await p.evaluate(() => location.search));
console.log('page2 rows:', (await ids()).join(' / '));
console.log('page2 label:', await p.evaluate(() => (document.body.innerText.match(/Page \d+ of \d+/) || [])[0]));
await p.evaluate(() => window.scrollTo(0, 0));
await new Promise(r => setTimeout(r, 800));
await p.screenshot({ path: '/downloads/p8-marketplace-page2.png' });
await b.close();
