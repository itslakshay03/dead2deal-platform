import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage'],protocolTimeout:180000});
const p=await b.newPage();
await p.goto('file:///tmp/handover.html',{waitUntil:'load',timeout:120000});
await p.pdf({path:'/downloads/Dead2Deal-handover.pdf',format:'A4',printBackground:true,margin:{top:'18mm',bottom:'18mm',left:'16mm',right:'16mm'},displayHeaderFooter:true,headerTemplate:'<div style="font-size:8px;width:100%;text-align:right;padding-right:16mm;color:#666">Dead2Deal handover</div>',footerTemplate:'<div style="font-size:8px;width:100%;text-align:center;color:#666"><span class="pageNumber"></span> / <span class="totalPages"></span></div>'});
await b.close();
console.log('pdf written');
