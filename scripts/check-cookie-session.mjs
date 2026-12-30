import puppeteer from 'puppeteer-core';
const APP='http://127.0.0.1:4229';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage'],protocolTimeout:180000});
const p=await b.newPage(); await p.setViewport({width:1440,height:900});
const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,120)));

// Sign in through the UI, as a person would.
await p.goto(`${APP}/login`,{waitUntil:'domcontentloaded',timeout:120000});
for(let i=0;i<20;i++){ if(await p.evaluate(()=>document.querySelectorAll('input').length>=2)) break; await new Promise(r=>setTimeout(r,1500)); }
const ins=await p.$$('input');
await ins[0].click({clickCount:3}); await ins[0].type('priya@buildright.in');
await ins[1].click({clickCount:3}); await ins[1].type('buyer123');
for(const btn of await p.$$('button')){ const t=await p.evaluate(el=>el.innerText,btn); if(/log ?in|sign in/i.test(t)){ await btn.click(); break; } }
await new Promise(r=>setTimeout(r,7000));
console.log('after sign-in url:', p.url());

const storage = await p.evaluate(() => {
  const out = {};
  for (let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); out[k]=(localStorage.getItem(k)||'').slice(0,40); }
  return out;
});
console.log('localStorage keys:', JSON.stringify(Object.keys(storage)));
console.log('any token-looking value in localStorage:', /eyJ[A-Za-z0-9_-]{10,}/.test(JSON.stringify(storage)));

const cookies = await p.cookies();
console.log('cookies:', cookies.map(c=>`${c.name} httpOnly=${c.httpOnly} sameSite=${c.sameSite}`).join(' | '));

// Reload: the session must survive on the cookie alone.
await p.goto(`${APP}/orders`,{waitUntil:'domcontentloaded',timeout:120000});
await new Promise(r=>setTimeout(r,6000));
console.log('after reload /orders url:', p.url());
console.log('orders page says signed-in:', await p.evaluate(()=>/Your orders|orders/i.test(document.body.innerText)));

// A full page reload with a cleared JS heap is the real test.
await p.reload({waitUntil:'domcontentloaded',timeout:120000});
await new Promise(r=>setTimeout(r,6000));
console.log('after hard reload url:', p.url());

// Sign out from the profile page if there is a control for it, otherwise call the API path.
await p.goto(`${APP}/profile`,{waitUntil:'domcontentloaded',timeout:120000});
await new Promise(r=>setTimeout(r,5000));
const signedOut = await p.evaluate(async () => {
  const r = await fetch('http://127.0.0.1:5163/api/auth/logout', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:'{}' });
  return r.status;
});
console.log('logout status:', signedOut);
await p.goto(`${APP}/orders`,{waitUntil:'domcontentloaded',timeout:120000});
await new Promise(r=>setTimeout(r,5000));
console.log('after logout, /orders url:', p.url());
console.log('errors:', errs.join(' || ')||'none');
await p.screenshot({path:'/downloads/p9-cookie-session.png'});
await b.close();
