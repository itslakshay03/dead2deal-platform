import puppeteer from 'puppeteer-core';
const APP='http://127.0.0.1:4229', API='http://127.0.0.1:5163/api';
const products=(await (await fetch(`${API}/products?limit=1`)).json()).products||[];
const pid=products[0]?.id, sid=products[0]?.sellerId||products[0]?.seller?.id;
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage'],protocolTimeout:120000});
const p=await b.newPage();
for (const path of ['/how-it-works','/resources',pid?`/marketplace/${pid}`:null,sid?`/sellers/${sid}`:null].filter(Boolean)) {
  await p.goto(APP+path,{waitUntil:'domcontentloaded',timeout:90000});
  await new Promise(r=>setTimeout(r,3000));
  const t=await p.evaluate(()=>({title:document.title,desc:document.querySelector('meta[name=description]')?.content?.slice(0,80)}));
  console.log(path,'->',JSON.stringify(t));
}
await b.close();
