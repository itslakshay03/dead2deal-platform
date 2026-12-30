import puppeteer from 'puppeteer-core';
const APP='http://127.0.0.1:4229';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage'],protocolTimeout:120000});
for (const [w,h,name,mobile] of [[1440,1000,'/downloads/p8-final-marketplace.png',false],[390,844,'/downloads/p8-final-marketplace-mobile.png',true]]) {
  const p=await b.newPage();
  await p.setViewport({width:w,height:h,isMobile:mobile,hasTouch:mobile});
  await p.goto(`${APP}/marketplace`,{waitUntil:'domcontentloaded',timeout:90000});
  for(let i=0;i<20;i++){ if(await p.evaluate(()=>/Showing [0-9]+/.test(document.body.innerText)).catch(()=>false)) break; await new Promise(r=>setTimeout(r,1500)); }
  console.log(name, (await p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | '))).slice(0,260));
  await p.screenshot({path:name});
  await p.close();
}
await b.close();
