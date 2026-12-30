import puppeteer from 'puppeteer-core';
const APP='http://127.0.0.1:4229', API='http://127.0.0.1:5163/api';
const r=await (await fetch(`${API}/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'rajesh@ksbsurplus.in',password:'seller123'})})).json();
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage'],protocolTimeout:120000});
const p=await b.newPage();
await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
await p.goto(`${APP}/login`,{waitUntil:'domcontentloaded',timeout:90000});
await p.evaluate(([t,rf])=>{localStorage.setItem('dead2deal_access_token',t);localStorage.setItem('dead2deal_refresh_token',rf);},[r.accessToken,r.refreshToken]);
await p.goto(`${APP}/inventory`,{waitUntil:'domcontentloaded',timeout:90000});
await new Promise(x=>setTimeout(x,6000));
const out=await p.evaluate(()=>{
  const un=[...document.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(el=>{
    if(el.getAttribute('aria-label')||el.getAttribute('aria-labelledby'))return false;
    if(el.id&&document.querySelector(`label[for="${el.id}"]`))return false;
    return !el.closest('label');
  });
  return {unlabelled:un.length, sample: un.slice(0,3).map(e=>e.className.toString().slice(0,40)), statusLabels: [...document.querySelectorAll('select')].filter(s=>/Change status/.test(s.getAttribute('aria-label')||'')).length};
});
console.log(JSON.stringify(out));
await b.close();
