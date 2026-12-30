import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL;
const TOKEN = process.env.VERIFY_TOKEN;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'], protocolTimeout: 120000 });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1000 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
await p.goto(`${APP}/verify-email?token=${encodeURIComponent(TOKEN)}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /Email address confirmed|Already confirmed|did not work/.test(document.body.innerText)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1200)); }
console.log('page:', (await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '))).slice(0, 420));
await p.screenshot({ path: '/downloads/p8-verify-email.png' });

await p.goto(`${APP}/verify-email?token=tampered.signature`, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 20; i += 1) { if (await p.evaluate(() => /did not work|not valid/.test(document.body.innerText)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1200)); }
console.log('tampered page:', (await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '))).slice(0, 260));
await p.screenshot({ path: '/downloads/p8-verify-email-bad.png' });
console.log('errors:', errs.join(' || ') || 'none');
await b.close();
