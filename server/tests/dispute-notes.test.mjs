import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { startTestServer, makeApi, uniqueEmail, seedParties } from './helpers.mjs';
import { prisma, disconnectDatabase } from '../src/config/db.js';

/**
 * An admin's note on a dispute is a record, not a browser artefact.
 *
 * It has to survive a refresh and be there for the next admin, which means it is written to the
 * platform and read back with the dispute.
 */

let ctx;
let api;

before(async () => {
  ctx = await startTestServer();
  api = makeApi(ctx.baseUrl);
});

after(async () => {
  await ctx.close();
  await disconnectDatabase();
});

async function adminToken() {
  const email = uniqueEmail('dispute-admin');
  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash('AdminPass123!', 10),
      name: 'Dispute Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  const login = await api('POST', '/auth/login', { body: { email, password: 'AdminPass123!', portal: 'admin' } });
  assert.equal(login.status, 200, JSON.stringify(login.body));
  return login.body.accessToken;
}

async function openDispute() {
  const parties = await seedParties(api, { quantity: 2, unitPrice: 500 });
  const order = await api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity: 1, shippingAddress: 'Plot 3, Sector 62, Noida, 201309' },
  });
  assert.equal(order.status, 201, JSON.stringify(order.body));

  const dispute = await api('POST', '/disputes', {
    token: parties.buyerToken,
    body: { orderId: order.body.order.id, reason: 'Goods not as described', description: 'Wrong model shipped.' },
  });
  assert.equal(dispute.status, 201, JSON.stringify(dispute.body));
  return dispute.body.dispute;
}

test('an admin note is stored and comes back with the dispute', async () => {
  const dispute = await openDispute();
  const token = await adminToken();

  const added = await api('POST', `/disputes/${dispute.id}/notes`, {
    token,
    body: { body: 'Called the buyer; photos of the wrong model received.' },
  });
  assert.equal(added.status, 201, JSON.stringify(added.body));
  assert.equal(added.body.notes.length, 1);

  // A second read is what a refresh does: the note must still be there.
  const read = await api('GET', `/disputes/${dispute.id}`, { token });
  assert.equal(read.status, 200);
  assert.equal(read.body.dispute.notes.length, 1);
  assert.equal(read.body.dispute.notes[0].body, 'Called the buyer; photos of the wrong model received.');
  assert.equal(read.body.dispute.notes[0].authorName, 'Dispute Admin');
});

test('a buyer cannot write an admin note, and an empty note is refused', async () => {
  const parties = await seedParties(api, { quantity: 2, unitPrice: 500 });
  const dispute = await openDispute();
  const token = await adminToken();

  const asBuyer = await api('POST', `/disputes/${dispute.id}/notes`, {
    token: parties.buyerToken,
    body: { body: 'I should not be able to write this.' },
  });
  assert.equal(asBuyer.status, 403);

  const empty = await api('POST', `/disputes/${dispute.id}/notes`, { token, body: { body: '   ' } });
  assert.equal(empty.status, 422);

  const html = await api('POST', `/disputes/${dispute.id}/notes`, { token, body: { body: '<b>bold</b>' } });
  assert.equal(html.status, 422);

  const missing = await api('POST', '/disputes/does-not-exist/notes', { token, body: { body: 'note' } });
  assert.equal(missing.status, 404);
});
