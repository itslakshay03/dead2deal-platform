import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { startTestServer, makeApi, uniqueEmail } from './helpers.mjs';
import { prisma } from '../src/config/db.js';

/**
 * The picture leaves with the record that owned it.
 *
 * Uploading writes a stored file and an Asset row. Deleting the listing or the account must remove
 * both, and must keep a file that another record still shows. The suite runs on the local storage
 * driver (no Cloudinary keys in CI), so "the file is gone" is a missing file on disk; the same
 * storage.delete call is what destroys the Cloudinary object in production.
 */

// A real 1x1 PNG: the upload path checks the bytes, not the name.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const fileOf = (publicId) => path.join(process.cwd(), 'uploads', String(publicId).replace(/^local:/, ''));

async function upload(baseUrl, token, { inventoryItemId } = {}) {
  const form = new FormData();
  if (inventoryItemId) form.append('inventoryItemId', inventoryItemId);
  form.append('images', new Blob([PNG], { type: 'image/png' }), 'qa-1x1.png');
  const res = await fetch(`${baseUrl}/assets/products/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function sellerWithListing(api) {
  const email = uniqueEmail('ac-seller');
  const reg = await api('POST', '/auth/register', {
    body: { email, password: 'SellerPass123!', name: 'Asset Cleanup Seller', role: 'SELLER' },
  });
  assert.equal(reg.status, 201, JSON.stringify(reg.body));
  const token = reg.body.accessToken;
  const listing = await api('POST', '/inventory', {
    token,
    body: { title: 'Asset cleanup lot', category: 'Industrial Machinery', quantity: 3, unitPrice: 500, condition: 'USED' },
  });
  assert.equal(listing.status, 201, JSON.stringify(listing.body));
  return { email, token, userId: reg.body.user.id, listingId: listing.body.item.id };
}

async function adminToken(api) {
  const email = uniqueEmail('ac-admin');
  await prisma.user.create({
    data: { email, passwordHash: await bcrypt.hash('AdminPass123!', 10), name: 'Asset Cleanup Admin', role: 'ADMIN', status: 'ACTIVE' },
  });
  const login = await api('POST', '/auth/login', { body: { email, password: 'AdminPass123!', portal: 'admin' } });
  assert.equal(login.status, 200, JSON.stringify(login.body));
  return login.body.accessToken;
}

test('asset cleanup: deleting a listing removes its picture and its asset row', async () => {
  const { baseUrl, close, api } = await (async () => {
    const s = await startTestServer();
    return { ...s, api: makeApi(s.baseUrl) };
  })();
  try {
    const seller = await sellerWithListing(api);
    const up = await upload(baseUrl, seller.token, { inventoryItemId: seller.listingId });
    assert.equal(up.status, 201, JSON.stringify(up.body));
    const asset = up.body.uploadedAssets[0];
    const stored = await prisma.asset.findUnique({ where: { id: asset.id } });
    assert.ok(stored, 'the asset row was written');
    assert.ok(existsSync(fileOf(stored.publicId)), 'the file is on disk before the delete');

    const del = await api('DELETE', `/inventory/${seller.listingId}`, { token: seller.token });
    assert.equal(del.status, 200, JSON.stringify(del.body));

    assert.equal(await prisma.asset.count({ where: { id: asset.id } }), 0, 'the asset row is gone');
    assert.equal(existsSync(fileOf(stored.publicId)), false, 'the stored file is gone');
  } finally {
    await close();
  }
});

test('asset cleanup: a picture another listing still shows is kept', async () => {
  const s = await startTestServer();
  const api = makeApi(s.baseUrl);
  try {
    const seller = await sellerWithListing(api);
    const up = await upload(s.baseUrl, seller.token, { inventoryItemId: seller.listingId });
    assert.equal(up.status, 201, JSON.stringify(up.body));
    const stored = await prisma.asset.findUnique({ where: { id: up.body.uploadedAssets[0].id } });

    // A second listing shows the same picture, as a copied listing would.
    const second = await api('POST', '/inventory', {
      token: seller.token,
      body: { title: 'Asset cleanup lot two', category: 'Industrial Machinery', quantity: 2, unitPrice: 500, condition: 'USED', images: [stored.secureUrl] },
    });
    assert.equal(second.status, 201, JSON.stringify(second.body));

    const del = await api('DELETE', `/inventory/${seller.listingId}`, { token: seller.token });
    assert.equal(del.status, 200, JSON.stringify(del.body));

    assert.equal(await prisma.asset.count({ where: { id: stored.id } }), 0, 'the row of the deleted listing goes');
    assert.equal(existsSync(fileOf(stored.publicId)), true, 'the file stays because another listing shows it');
  } finally {
    await s.close();
  }
});

test('asset cleanup: deleting an account removes the pictures it uploaded', async () => {
  const s = await startTestServer();
  const api = makeApi(s.baseUrl);
  try {
    const seller = await sellerWithListing(api);
    // An upload that belongs to the account but to no listing.
    const up = await upload(s.baseUrl, seller.token);
    assert.equal(up.status, 201, JSON.stringify(up.body));
    const stored = await prisma.asset.findUnique({ where: { id: up.body.uploadedAssets[0].id } });
    assert.ok(existsSync(fileOf(stored.publicId)), 'the file is on disk before the delete');

    const admin = await adminToken(api);
    const del = await api('DELETE', `/admin/users/${seller.userId}`, { token: admin });
    assert.equal(del.status, 200, JSON.stringify(del.body));

    assert.equal(await prisma.asset.count({ where: { id: stored.id } }), 0, 'the asset row is gone');
    assert.equal(existsSync(fileOf(stored.publicId)), false, 'the stored file is gone');
  } finally {
    await s.close();
  }
});
