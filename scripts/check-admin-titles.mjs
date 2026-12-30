import puppeteer from 'puppeteer-core';
const APP='http://127.0.0.1:4229';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage'],protocolTimeout:180000});
const p=await b.newPage(); await p.setViewport({width:1440,height:900});
await p.goto(`${APP}/admin-login`,{waitUntil:'domcontentloaded',timeout:120000});
for(let i=0;i<20;i++){ if(await p.evaluate(()=>document.querySelectorAll('input').length>=2)) break; await new Promise(r=>setTimeout(r,1500)); }
const ins=await p.$$('input');
await ins[0].click({clickCount:3}); await ins[0].type('ops@dead2deal.test');
await ins[1].click({clickCount:3}); await ins[1].type('local-admin-check-2026');
for(const btn of await p.$$('button')){ const t=await p.evaluate(el=>el.innerText,btn); if(/sign in|log ?in/i.test(t)){ await btn.click(); break; } }
await new Promise(r=>setTimeout(r,8000));
console.log('signed in at:', p.url());
for (const path of ['/admin','/admin/disputes','/admin/users','/admin/kyc','/admin/analytics','/admin/settings']) {
  await p.goto(APP+path,{waitUntil:'domcontentloaded',timeout:90000});
  await new Promise(r=>setTimeout(r,3500));
  const t=await p.evaluate(()=>({title:document.title, desc:(document.querySelector('meta[name=description]')||{}).content?.slice(0,60)}));
  console.log(path.padEnd(20),'->',t.title,'|',t.desc,'| at', new URL(p.url()).pathname);
}
await b.close();
