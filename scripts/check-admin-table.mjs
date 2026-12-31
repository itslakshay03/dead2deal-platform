// Visual check for the admin inventory table at 375px and 1280px.
// Run after an admin account exists: node scripts/check-admin-table.mjs <email> <password>
import puppeteer from 'puppeteer-core';
const SITE='https://itslakshay03.github.io/dead2deal-platform/';
const email=process.argv[2]; const password=process.argv[3];
if(!email||!password){ console.error('usage: node scripts/check-admin-table.mjs <email> <password>'); process.exit(2); }
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage'],protocolTimeout:120000});
const p=await b.newPage();
async function signIn(){
  await p.goto(SITE+'admin-login',{waitUntil:'domcontentloaded',timeout:90000});
  await new Promise(r=>setTimeout(r,2500));
  await p.type('input[type=email]',email); await p.type('input[type=password]',password);
  await p.click('button[type=submit]'); await new Promise(r=>setTimeout(r,7000));
  await p.evaluate(()=>{const n=[...document.querySelectorAll('button')].find(b=>/not now/i.test(b.textContent));if(n)n.click()});
  return p.url();
}
const measure = async () => p.evaluate(()=>{
  const table=document.querySelector('table');
  if(!table) return {noTable:true, url:location.pathname, body:document.body.innerText.slice(0,120)};
  const rect=table.getBoundingClientRect();
  const heads=[...document.querySelectorAll('thead th')].map(th=>({text:th.innerText.trim(),w:Math.round(th.getBoundingClientRect().width),visible:th.getBoundingClientRect().width>0}));
  const firstRow=[...document.querySelectorAll('tbody tr')][0];
  const cells=firstRow?[...firstRow.querySelectorAll('td')].map(td=>{
    const r=td.getBoundingClientRect();
    const lineH=parseFloat(getComputedStyle(td).lineHeight)||18;
    return {text:td.innerText.replace(/\s+/g,' ').trim().slice(0,40), w:Math.round(r.width), lines:Math.round(r.height/lineH), visible:r.width>0};
  }):[];
  return {url:location.pathname, tableW:Math.round(rect.width), vw:window.innerWidth,
    docScroll:document.documentElement.scrollWidth, overflowX:document.documentElement.scrollWidth>window.innerWidth,
    heads, cells, rows:document.querySelectorAll('tbody tr').length,
    invalid:/Invalid Date/.test(document.body.innerText)};
});
await p.setViewport({width:375,height:812,isMobile:true,hasTouch:true});
console.log('login ->', await signIn());
await p.goto(SITE+'admin/inventory',{waitUntil:'domcontentloaded',timeout:90000}); await new Promise(r=>setTimeout(r,5000));
console.log('MOBILE', JSON.stringify(await measure(),null,0));
await p.screenshot({path:'/downloads/admin-inventory-375.png'});
await p.setViewport({width:1280,height:900});
await p.goto(SITE+'admin/inventory',{waitUntil:'domcontentloaded',timeout:90000}); await new Promise(r=>setTimeout(r,5000));
console.log('DESKTOP', JSON.stringify(await measure(),null,0));
await p.screenshot({path:'/downloads/admin-inventory-1280.png'});
await b.close();
