import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties, uniqueEmail } from './helpers.mjs';
import { disconnectDatabase } from '../src/config/db.js';

/**
 * The order invoice is a real PDF, and only the parties on the order can fetch it.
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

async function anOrder() {
  const parties = await seedParties(api, { quantity: 3, unitPrice: 750 });
  const order = await api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity: 2, shippingAddress: 'Plot 11, Sector 63, Noida, 201301' },
  });
  assert.equal(order.status, 201, JSON.stringify(order.body));
  return { parties, order: order.body.order };
}

test('the buyer gets a PDF invoice with the order on it', async () => {
  const { parties, order } = await anOrder();

  const response = await fetch(`${ctx.baseUrl}/orders/${order.id}/invoice`, {
    headers: { Authorization: `Bearer ${parties.buyerToken}` },
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') || '', /application\/pdf/);
  assert.match(response.headers.get('content-disposition') || '', /attachment; filename="invoice-/);

  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.slice(0, 5).toString(), '%PDF-');
  assert.ok(bytes.length > 500, 'the file has content');

  const text = bytes.toString('latin1');
  assert.match(text, /Proforma invoice|Tax invoice/, 'it says which kind of document it is');
  // The header carries the number a buyer can quote on a call. It used to print the raw
  // database id, which reads like a serial but is not one.
  assert.ok(order.invoiceNumber, 'the order was given an invoice number');
  assert.ok(text.includes(order.invoiceNumber), 'the invoice number is on it');
  assert.ok(!text.includes(order.id), 'the raw database id is not printed');
});

test('someone else cannot fetch it, and an anonymous caller is refused', async () => {
  const { order } = await anOrder();

  const strangerEmail = uniqueEmail('invoice-stranger');
  const stranger = await api('POST', '/auth/register', {
    body: { email: strangerEmail, password: 'StrangerPass123!', name: 'Stranger', role: 'BUYER' },
  });

  const asStranger = await api('GET', `/orders/${order.id}/invoice`, { token: stranger.body.accessToken });
  assert.equal(asStranger.status, 403);

  const anon = await api('GET', `/orders/${order.id}/invoice`);
  assert.equal(anon.status, 401);
});
