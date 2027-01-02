import { request } from '@playwright/test';
import { Client } from 'pg';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * Shared setup for the browser flows.
 *
 * Accounts and listings are created through the API the same way a real client would; the browser
 * then does the part the desk asked to see. Nothing here touches anything but the suite's own
 * database and API.
 */
// The desk's listing categories, copied here so the browser suite does not import server code
// (the server package is ESM with its own module settings; the suite runs as its own package).
export const LISTING_CATEGORIES = [
  'Industrial Machinery', 'Electrical & Electronics', 'Metals & Raw Materials',
  'Chemicals & Polymers', 'Packaging Materials', 'Automotive Components',
  'Furniture & Office Equipment', 'Pharmaceuticals', 'Textiles & Apparel',
  'Food & Beverages', 'Construction & Infrastructure', 'IT Equipment', 'Other',
];

export const API = (process.env.E2E_API_URL || 'http://127.0.0.1:5000/api').replace(/\/+$/, '') + '/';
export const API_LOG = process.env.E2E_API_LOG || '/tmp/api.log';

// Digits are avoided in listing titles: the contact-details guard reads a run of digits as a phone
// number and refuses the listing.
const word = () => (Math.random().toString(36).replace(/[^a-z]/gi, '').slice(0, 6) || 'alpha');
export const uniqueWord = word;
export const uniqueEmail = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;

/**
 * The cookie notice sits at the bottom of every page and covers the lower part of the viewport, so
 * a click on a card below the fold lands on the notice instead. Dismiss it first.
 */
export async function dismissCookieBanner(page) {
  const got = page.getByRole('button', { name: /got it/i });
  if (await got.count()) await got.first().click().catch(() => {});
}

/** The pages are lazily loaded chunks: the shell renders before the page's own fields do. */
export async function waitForField(page, selector, timeout = 25000) {
  await page.waitForSelector(selector, { state: 'visible', timeout });
}

export async function apiContext() {
  return request.newContext({ baseURL: API, extraHTTPHeaders: { Accept: 'application/json' } });
}

export async function register(api, role, overrides = {}) {
  const email = overrides.email || uniqueEmail(role.toLowerCase());
  const password = overrides.password || 'Passw0rd!123';
  const res = await api.post('auth/register', {
    data: { email, password, name: `E2E ${role}`, role, ...overrides.body },
  });
  if (res.status() !== 201) throw new Error(`register ${role} failed: ${res.status()} ${await res.text()}`);
  const body = await res.json();
  // The response sets a session cookie; the context keeps it and the server reads it before the
  // bearer header, so a later call with another account's token would act as this one.
  await api.clearCookies();
  return { email, password, token: body.accessToken, userId: body.user.id };
}

export async function createListing(api, sellerToken, overrides = {}) {
  const res = await api.post('inventory', {
    headers: { Authorization: `Bearer ${sellerToken}` },
    data: {
      title: `E2E lot ${word()}`,
      category: 'Industrial Machinery',
      quantity: 10,
      unitPrice: 1000,
      moq: 1,
      condition: 'NEW_UNUSED',
      status: 'ACTIVE',
      ...overrides,
    },
  });
  if (res.status() !== 201) throw new Error(`listing failed: ${res.status()} ${await res.text()}`);
  const body = await res.json();
  return body.item;
}

/** The order path refuses to price a category with no rate, so the suite sets the desk's rates. */
export async function setGstRates(rate = 18) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const value = JSON.stringify(Object.fromEntries(LISTING_CATEGORIES.map((c) => [c, rate])));
    await client.query(
      `INSERT INTO "PlatformSetting" ("key", "value", "updatedAt") VALUES ($1, $2, now())
       ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value", "updatedAt" = now()`,
      ['goods_gst_rates', value]
    );
    await client.query(
      `INSERT INTO "PlatformSetting" ("key", "value", "updatedAt") VALUES ($1, $2, now())
       ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value", "updatedAt" = now()`,
      ['goods_gst_rates_source', JSON.stringify('client')]
    );
  } finally {
    await client.end();
  }
}

/** The desk's own account: a registered account promoted in the database, so no hash is invented. */
export async function promoteToAdmin(email) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('UPDATE "User" SET role = \'ADMIN\' WHERE email = $1', [email]);
  } finally {
    await client.end();
  }
}

/**
 * CI sends no mail, so the confirmation and reset links are written to the API log instead. The
 * suite reads that line back: the link is real, only its delivery is not.
 */
export async function readLinkFromLog(pattern, { tries = 20 } = {}) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const text = readFileSync(API_LOG, 'utf8');
      const matches = [...text.matchAll(pattern)].map((m) => m[0]);
      if (matches.length) return matches[matches.length - 1];
    } catch {
      /* the log may not exist yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}


/** The accounts, rates and listing the global setup created for this run. */

export function loadFixtures() {
  const here = dirname(fileURLToPath(import.meta.url));
  return JSON.parse(readFileSync(join(here, '..', '.fixtures.json'), 'utf8'));
}
