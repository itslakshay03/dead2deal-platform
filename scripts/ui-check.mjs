/**
 * UI consistency check, run against a live build.
 *
 * The shell renders a notification count on every page. It must be the same number
 * everywhere: a count that changes as you navigate is the kind of bug a client spots
 * immediately and never trusts again.
 *
 * Usage (with the API on :5055 and `vite preview` on :4173):
 *   DEMO_EMAIL=seller@example.test node scripts/ui-check.mjs
 */
import puppeteer from 'puppeteer-core';

const BASE = process.env.UI_BASE || 'http://localhost:4173';
const API = process.env.UI_API || 'http://127.0.0.1:5055/api';
const EMAIL = process.env.DEMO_EMAIL;
const PASSWORD = process.env.DEMO_PASSWORD || 'SellerPass123!';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const PAGES = ['/dashboard', '/analytics', '/buyer-matching', '/inventory', '/notifications'];

if (!EMAIL) {
  console.error('DEMO_EMAIL is required: the check signs in as a real seller.');
  process.exit(2);
}

const health = await fetch(`${API}/health`).catch(() => null);
if (!health || !health.ok) {
  console.error(`API not reachable at ${API}; start the server first.`);
  process.exit(2);
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  defaultViewport: { width: 1360, height: 1000 },
});

try {
  const page = await browser.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#login-email', { timeout: 15000 });
  await page.type('#login-email', EMAIL);
  await page.type('#login-password', PASSWORD);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 20000 }).catch(() => null),
    page.click('button[type="submit"]'),
  ]);
  await new Promise((r) => setTimeout(r, 2500));

  if (!page.url().includes('/dashboard')) {
    console.error(`Sign-in failed, landed on ${page.url()}`);
    process.exit(1);
  }

  const counts = {};
  for (const path of PAGES) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 2200));
    const text = await page.evaluate(() => document.body.innerText);
    const match = text.match(/Notifications\s*\n?\s*(\d+)/);
    counts[path] = match ? match[1] : 'none';
  }

  const values = Object.values(counts);
  const unique = [...new Set(values)];
  console.log('unread count by page:', JSON.stringify(counts));

  if (unique.length !== 1) {
    console.error(`MISMATCH: the shell shows different unread counts across pages: ${unique.join(', ')}`);
    process.exit(1);
  }
  console.log(`OK: unread count is ${unique[0]} on every page.`);
} finally {
  await browser.close();
}
