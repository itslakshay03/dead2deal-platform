import puppeteer from 'puppeteer-core';
const APP='http://127.0.0.1:4229', API='http://127.0.0.1:5163/api';
async function login(email,password,portal){const r=await (await fetch(`${API}/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,...(portal?{portal}:{})})})).json();return {token:r.accessToken,refresh:r.refreshToken};}
const buyer=await login('priya@buildright.in','buyer123');
const seller=await login('rajesh@ksbsurplus.in','seller123');
const admin=await login('ops@dead2deal.test','local-admin-check-2026','admin');
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage'],protocolTimeout:180000});
const p=await b.newPage(); await p.setViewport({width:1440,height:900});
async function check(session, path){
  await p.goto(`${APP}/login`,{waitUntil:'domcontentloaded',timeout:90000});
  await p.evaluate(([t,r])=>{localStorage.setItem('dead2deal_access_token',t);localStorage.setItem('dead2deal_refresh_token',r);},[session.token,session.refresh]);
  await p.goto(APP+path,{waitUntil:'domcontentloaded',timeout:90000});
  await new Promise(r=>setTimeout(r,3500));
  const t=await p.evaluate(()=>({title:document.title, desc:(document.querySelector('meta[name=description]')||{}).content?.slice(0,70)}));
  console.log(path.padEnd(22), '->', t.title, '|', t.desc);
}
for (const path of ['/orders','/wishlist','/cart','/notifications','/profile']) await check(buyer, path);
for (const path of ['/dashboard','/inventory','/offers','/analytics','/settings']) await check(seller, path);
for (const path of ['/admin','/admin/disputes','/admin/users','/admin/kyc','/admin/analytics','/admin/settings']) await check(admin, path);
await b.close();
