import puppeteer from 'puppeteer-core';
const APP='http://127.0.0.1:4229', API='http://127.0.0.1:5163/api';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage'],protocolTimeout:180000});
const p=await b.newPage();
await p.setViewport({width:1440,height:900});
const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,120)));

await p.goto(`${APP}/admin-login`,{waitUntil:'domcontentloaded',timeout:120000});
for(let i=0;i<20;i++){ if(await p.evaluate(()=>document.querySelectorAll('input').length>=2)) break; await new Promise(r=>setTimeout(r,1500)); }
const ins=await p.$$('input');
await ins[0].click({clickCount:3}); await ins[0].type('ops@dead2deal.test');
await ins[1].click({clickCount:3}); await ins[1].type('local-admin-check-2026');
for(const btn of await p.$$('button')){ const t=await p.evaluate(el=>el.innerText,btn); if(/sign in|log ?in/i.test(t)){ await btn.click(); break; } }
await new Promise(r=>setTimeout(r,7000));
await p.goto(`${APP}/admin/disputes`,{waitUntil:'domcontentloaded',timeout:120000});
await new Promise(r=>setTimeout(r,6000));

const badge = async () => p.evaluate(() => {
  const el=[...document.querySelectorAll('a')].find(a=>/Disputes/.test(a.innerText));
  if(!el) return 'no disputes link';
  const badge=el.querySelector('span[title*="dispute"], span[title*="Dispute"]');
  return badge ? badge.innerText.trim() : 'no badge';
});
console.log('badge before resolve:', await badge());

// Fill the first unresolved dispute's outcome and resolution with real input events, then save it.
const selects = await p.$$('select');
let outcomeSelect = null;
for (const sel of selects) {
  const has = await p.evaluate((el) => [...el.options].some((o) => /REFUND|RELEASE|SPLIT|PARTIAL/i.test(o.value || '')), sel);
  if (has) { outcomeSelect = sel; break; }
}
if (!outcomeSelect) { console.log('no outcome select found'); await b.close(); process.exit(1); }
const values = await p.evaluate((el) => [...el.options].map((o) => o.value).filter(Boolean), outcomeSelect);
await outcomeSelect.select(values[0]);
const areas = await p.$$('textarea');
await areas[0].click();
await areas[0].type('Badge refresh check: resolution recorded by the automated check.');
await new Promise((r) => setTimeout(r, 500));
const clicked = await p.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => /record resolution/i.test(b.innerText));
  if (!btn) return false;
  btn.click();
  return true;
});
console.log('clicked Record resolution:', clicked);
await new Promise((r) => setTimeout(r, 5000));
console.log('notice:', (await p.evaluate(() => (document.body.innerText.match(/(Resolution recorded[^\n]*|Pick an outcome[^\n]*|Could not save[^\n]*)/) || ['(none)'])[0])));
console.log('badge after resolve (no reload):', await badge());
await p.screenshot({ path: '/downloads/p8-dispute-badge.png' });
console.log('errors:', errs.join(' || ')||'none');
await b.close();
