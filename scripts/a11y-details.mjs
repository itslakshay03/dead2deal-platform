import puppeteer from 'puppeteer-core';
const APP='http://127.0.0.1:4229', API='http://127.0.0.1:5163/api';
async function login(email,password,portal){const r=await (await fetch(`${API}/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,...(portal?{portal}:{})})})).json();return {token:r.accessToken,refresh:r.refreshToken};}
const buyer=await login('priya@buildright.in','buyer123');
const seller=await login('rajesh@ksbsurplus.in','seller123');
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage'],protocolTimeout:120000});
async function look(session,path){
  const ctx=await b.createBrowserContext();const p=await ctx.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.goto(`${APP}/login`,{waitUntil:'domcontentloaded',timeout:90000});
  if(session) await p.evaluate(([t,r])=>{localStorage.setItem('dead2deal_access_token',t);localStorage.setItem('dead2deal_refresh_token',r);},[session.token,session.refresh]);
  await p.goto(APP+path,{waitUntil:'domcontentloaded',timeout:90000});
  await new Promise(r=>setTimeout(r,3500));
  const info=await p.evaluate(()=>{
    const h1=[...document.querySelectorAll('h1')].map(e=>e.innerText.trim().slice(0,50));
    const un=[...document.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(el=>{
      if(el.getAttribute('aria-label')||el.getAttribute('aria-labelledby'))return false;
      if(el.id&&document.querySelector(`label[for="${el.id}"]`))return false;
      return !el.closest('label');
    }).map(el=>`${el.tagName.toLowerCase()}${el.type?`[${el.type}]`:''} name=${el.name||'-'} ph="${(el.placeholder||'').slice(0,30)}" cls="${(el.className||'').toString().slice(0,40)}"`);
    return {h1,un};
  });
  console.log(`== ${path} h1=${JSON.stringify(info.h1)}`);
  info.un.forEach(u=>console.log('   ',u));
  await ctx.close();
}
await look(null,'/marketplace'); await look(null,'/faq'); await look(null,'/resources');
await look(buyer,'/orders'); await look(buyer,'/profile');
await look(seller,'/dashboard'); await look(seller,'/inventory');
await b.close();
