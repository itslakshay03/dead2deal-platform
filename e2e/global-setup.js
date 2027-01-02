import { request } from '@playwright/test';
import { Client } from 'pg';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * One setup for the whole browser run.
 *
 * The accounts, the GST rates and a listing are created once here, through the same API a client
 * uses, so every spec starts from the same known state and the run does not re-register an account
 * per test. The GST rates go in through the desk's own endpoint on purpose: the API caches the
 * rates it read at boot, and a row written straight into the database would not reach that cache.
 */
const here = dirname(fileURLToPath(import.meta.url));
const API = (process.env.E2E_API_URL || 'http://127.0.0.1:5000/api').replace(/\/+$/, '') + '/';
const CATEGORIES = [
  'Industrial Machinery', 'Electrical & Electronics', 'Metals & Raw Materials',
  'Chemicals & Polymers', 'Packaging Materials', 'Automotive Components',
  'Furniture & Office Equipment', 'Pharmaceuticals', 'Textiles & Apparel',
  'Food & Beverages', 'Construction & Infrastructure', 'IT Equipment', 'Other',
];
const unique = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;
const word = () => Math.random().toString(36).replace(/[0-9]/g, '').slice(0, 6) || 'alpha';

async function register(api, role, name) {
  const email = unique(role.toLowerCase());
  const password = 'Passw0rd!123';
  const res = await api.post('auth/register', { data: { email, password, name, role } });
  if (res.status() !== 201) throw new Error(`register ${role}: ${res.status()} ${await res.text()}`);
  const body = await res.json();
  return { email, password, token: body.accessToken, userId: body.user.id };
}

async function login(api, email, password, portal) {
  // An ADMIN account is refused at the public sign-in: the desk has its own portal.
  const res = await api.post('auth/login', { data: { email, password, ...(portal ? { portal } : {}) } });
  if (res.status() !== 200) throw new Error(`login ${email}: ${res.status()} ${await res.text()}`);
  return (await res.json()).accessToken;
}

export default async function globalSetup() {
  const api = await request.newContext({ baseURL: API, extraHTTPHeaders: { Accept: 'application/json' } });

  const admin = await register(api, 'BUYER', 'E2E Desk Admin');
  const seller = await register(api, 'SELLER', 'E2E Seller');
  const buyer = await register(api, 'BUYER', 'E2E Buyer');

  // Promote the desk account in the suite's own database, then sign in again for a token that
  // carries the ADMIN role.
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query('UPDATE "User" SET role = \'ADMIN\' WHERE email = $1', [admin.email]);
  await client.end();
  admin.token = await login(api, admin.email, admin.password, 'admin');
  // Registration and login both set a session cookie on this context; the server reads that cookie
  // before the bearer header, so without this the listing below would be created as the desk.
  await api.clearCookies();

  const rates = Object.fromEntries(CATEGORIES.map((c) => [c, 18]));
  const saved = await api.put('admin/settings/goods-gst-rates', {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { rates },
  });
  if (saved.status() !== 200) throw new Error(`gst rates: ${saved.status()} ${await saved.text()}`);

  const listingRes = await api.post('inventory', {
    headers: { Authorization: `Bearer ${seller.token}` },
    data: {
      title: `E2E Shop Lot ${word()}`,
      category: 'Industrial Machinery',
      quantity: 20,
      unitPrice: 1000,
      moq: 1,
      condition: 'NEW_UNUSED',
      status: 'ACTIVE',
    },
  });
  if (listingRes.status() !== 201) throw new Error(`listing: ${listingRes.status()} ${await listingRes.text()}`);
  const listing = (await listingRes.json()).item;
  if (listing.sellerId !== seller.userId) {
    throw new Error(`the listing was not created as the seller: listing sellerId=${listing.sellerId} seller userId=${seller.userId}`);
  }

  writeFileSync(join(here, '.fixtures.json'), JSON.stringify({ admin, seller, buyer, listing }, null, 2));
  await api.dispose();
}
