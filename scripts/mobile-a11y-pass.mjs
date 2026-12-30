import puppeteer from 'puppeteer-core';
const APP = process.env.APP_URL || 'http://127.0.0.1:4229';
const API = process.env.API_URL || 'http://127.0.0.1:5163/api';

async function login(email, password, portal) {
  const r = await (await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, ...(portal ? { portal } : {}) }) })).json();
  if (!r.accessToken) throw new Error(`login failed for ${email}: ${JSON.stringify(r).slice(0, 160)}`);
  return { token: r.accessToken, refresh: r.refreshToken };
}
const buyer = await login('priya@buildright.in', 'buyer123');
const seller = await login('rajesh@ksbsurplus.in', 'seller123');
const admin = await login('ops@dead2deal.test', 'local-admin-check-2026', 'admin');
const products = (await (await fetch(`${API}/products?limit=1`)).json()).products || [];
const productId = products[0]?.id;
const sellerId = products[0]?.sellerId || products[0]?.seller?.id;

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'], protocolTimeout: 180000 });
const rows = [];

async function visit(session, path, label, shot) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).replace(/\s+/g, ' ').slice(0, 90)));
  await page.goto(`${APP}/login`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  if (session) {
    await page.evaluate(([t, r]) => { localStorage.setItem('dead2deal_access_token', t); if (r) localStorage.setItem('dead2deal_refresh_token', r); }, [session.token, session.refresh]);
  }
  await page.goto(APP + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await new Promise((r) => setTimeout(r, 3500));
  const audit = await page.evaluate(() => {
    const imgsNoAlt = Array.from(document.querySelectorAll('img')).filter((i) => !i.hasAttribute('alt') || (i.getAttribute('alt') === '' && !i.closest('[aria-hidden="true"]'))).length;
    const namelessControls = Array.from(document.querySelectorAll('button, a[href], [role="button"]')).filter((el) => {
      const t = (el.innerText || '').trim();
      return !t && !el.getAttribute('aria-label') && !el.getAttribute('title') && !el.querySelector('img[alt]:not([alt=""])');
    }).length;
    const unlabelledInputs = Array.from(document.querySelectorAll('input:not([type="hidden"]), select, textarea')).filter((el) => {
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false;
      if (el.id && document.querySelector(`label[for="${el.id}"]`)) return false;
      return !el.closest('label');
    }).length;
    return {
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      imgsNoAlt, namelessControls, unlabelledInputs,
      h1: document.querySelectorAll('h1').length,
      title: document.title,
    };
  });
  rows.push({ label, path, ...audit, errs: errs.join(' ; ') });
  console.log(`${audit.scrollW > audit.clientW + 2 ? 'OVERFLOW' : 'ok      '} ${path.padEnd(30)} imgs-no-alt ${audit.imgsNoAlt} · nameless ${audit.namelessControls} · unlabelled ${audit.unlabelledInputs} · h1 ${audit.h1} · title "${audit.title.slice(0, 46)}"${errs.length ? ' · ERR ' + errs.join(' ; ') : ''}`);
  if (shot) await page.screenshot({ path: shot });
  await ctx.close();
}

for (const [p, label] of [['/', 'landing'], ['/marketplace', 'marketplace'], ['/how-it-works', 'how it works'], ['/resources', 'resources'], ['/about', 'about'], ['/contact', 'contact'], ['/faq', 'faq'], ['/terms', 'terms'], ['/privacy', 'privacy'], ['/login', 'login'], ['/signup', 'signup'], ['/forgot-password', 'forgot password']]) {
  await visit(null, p, label, p === '/faq' ? '/downloads/m8-faq.png' : null);
}
if (productId) await visit(null, `/marketplace/${productId}`, 'listing', '/downloads/m8-listing.png');
if (sellerId) await visit(null, `/sellers/${sellerId}`, 'storefront', '/downloads/m8-storefront.png');
for (const [p, label] of [['/orders', 'orders'], ['/wishlist', 'wishlist'], ['/cart', 'cart'], ['/notifications', 'notifications'], ['/profile', 'profile']]) {
  await visit(buyer, p, `buyer ${label}`, null);
}
for (const [p, label] of [['/dashboard', 'dashboard'], ['/inventory', 'inventory'], ['/offers', 'offers'], ['/analytics', 'analytics']]) {
  await visit(seller, p, `seller ${label}`, p === '/dashboard' ? '/downloads/m8-seller-dashboard.png' : null);
}
for (const [p, label] of [['/admin', 'admin overview'], ['/admin/disputes', 'admin disputes'], ['/admin/analytics', 'admin analytics'], ['/admin/settings', 'admin settings'], ['/admin/users', 'admin users']]) {
  await visit(admin, p, `admin ${label}`, p === '/admin' ? '/downloads/m8-admin.png' : null);
}
const bad = rows.filter((r) => r.scrollW > r.clientW + 2 || r.imgsNoAlt || r.namelessControls || r.unlabelledInputs || r.errs || r.h1 !== 1);
console.log(`\n${rows.length} pages checked · ${bad.length} with a finding`);
for (const r of bad) console.log(`  - ${r.path}: overflow ${r.scrollW}/${r.clientW} imgs-no-alt ${r.imgsNoAlt} nameless ${r.namelessControls} unlabelled ${r.unlabelledInputs} h1 ${r.h1} errs ${r.errs || 'none'}`);
await browser.close();
