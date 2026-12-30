import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const APP = process.env.APP_URL || 'http://127.0.0.1:4208';
const API = process.env.API_URL || 'http://127.0.0.1:5138/api';
const seed = JSON.parse(fs.readFileSync('/tmp/seed-verify.json', 'utf8'));
// A listing owned by the seeded seller, so the edit form has something real to load.
// Make a listing this seller owns, so the edit form has something of theirs to load.
const created = await fetch(`${API}/inventory`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${seed.sellerToken}` },
  body: JSON.stringify({ title: 'Edit load test lot', category: 'Industrial Machinery', condition: 'NEW_UNUSED', quantity: 2, unitPrice: 750 }),
});
const createdBody = await created.json();
const item = createdBody.item || createdBody.inventoryItem || createdBody.data || null;
console.log('editing:', item?.id, item?.title || item?.productName);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 180000 });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 950 });
await page.goto(APP + '/login', { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.evaluate(([t, r]) => {
  localStorage.setItem('dead2deal_access_token', t);
  localStorage.setItem('dead2deal_refresh_token', r);
}, [seed.sellerToken, seed.sellerRefresh]);
await page.goto(`${APP}/inventory/edit/${item.id}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
await new Promise((r) => setTimeout(r, 5000));
const value = await page.evaluate(() => document.querySelector('#prd-name')?.value || '');
await page.screenshot({ path: '/downloads/p7-edit-loaded.png', fullPage: false });
console.log('field value:', JSON.stringify(value));
console.log(value && value !== '' ? 'PASS | edit form loaded the listing from the platform' : 'FAIL | edit form is empty');
await browser.close();
