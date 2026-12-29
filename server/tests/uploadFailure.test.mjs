import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import { writeFile } from 'node:fs/promises';

/**
 * The failed-upload path, against a real HTTP server whose storage cannot write.
 *
 * A seller must be told the truth: the API has to answer with an error, and it must not
 * create an asset row pointing at an image that was never stored. LOCAL_UPLOAD_DIR is set
 * before the app is imported because the storage driver reads it once, at load time.
 */
// A path that cannot become a directory: the parent is a regular file, so mkdir fails
// immediately with ENOTDIR. (/proc paths hang instead of failing cleanly.)
const blocker = path.join(os.tmpdir(), `d2d-not-a-dir-${process.pid}`);
await writeFile(blocker, 'blocker');
process.env.LOCAL_UPLOAD_DIR = path.join(blocker, 'uploads');

const { startTestServer, makeApi, uniqueEmail } = await import('./helpers.mjs');
const { prisma } = await import('../src/config/db.js');
const { storage } = await import('../src/utils/storage.js');

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

test('the storage driver throws when it cannot write, instead of returning a dead URL', async () => {
  assert.equal(storage.driver, 'local', 'test must run on the local driver');
  await assert.rejects(
    () => storage.uploadBuffer(PNG, { originalName: 'pixel.png', mimeType: 'image/png' }),
    /EACCES|ENOENT|EPERM|EROFS|ENOTDIR|permission/i
  );
});

test('an upload that cannot be stored returns an error and records no asset', async () => {
  const { server, baseUrl, close } = await startTestServer();
  const api = makeApi(baseUrl);
  try {
    const email = uniqueEmail('upload-fail');
    const registered = await api('POST', '/auth/register', {
      body: { email, password: 'SellerPass123!', name: 'Upload Fail', role: 'SELLER' },
    });
    assert.equal(registered.status, 201);
    const token = registered.body.accessToken || registered.body.data?.accessToken;
    assert.ok(token, 'registration must return an access token');

    const form = new FormData();
    form.append('images', new Blob([PNG], { type: 'image/png' }), 'pixel.png');

    const res = await fetch(`${baseUrl}/assets/products/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });

    assert.ok(res.status >= 400, `expected an error status, got ${res.status}`);
    const body = await res.json().catch(() => ({}));
    assert.ok(!body.asset && !body.assets, 'no asset may be returned for an image that was never stored');

    const user = await prisma.user.findUnique({ where: { email } });
    const assets = await prisma.asset.count({ where: { uploaderId: user.id } });
    assert.equal(assets, 0, 'a failed upload must not create asset rows');
  } finally {
    await close();
    await prisma.$disconnect();
  }
});
