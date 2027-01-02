import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, makeApi, seedParties, uniqueEmail } from './helpers.mjs';
import { prisma } from '../src/config/db.js';
import bcrypt from 'bcryptjs';
import { emailVerificationService } from '../src/services/emailVerificationService.js';
import { passwordResetService } from '../src/services/passwordResetService.js';

/**
 * The write flows the launch audit could not test on the live site.
 *
 * Everything here runs against the suite's own database (the CI Postgres service), never the
 * platform's live one: no live keys, no live rows, no live settings. Each flow is its own test so
 * a failure names the flow.
 */
const ADDRESS = 'A-1 Test Street, Ghaziabad, Uttar Pradesh 201001';

async function ctx() {
  const s = await startTestServer();
  const api = makeApi(s.baseUrl);
  return { ...s, api };
}

async function makeAdmin(api) {
  const email = uniqueEmail('wf-admin');
  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash('AdminPass123!', 10),
      name: 'Write Flow Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  const login = await api('POST', '/auth/login', { body: { email, password: 'AdminPass123!', portal: 'admin' } });
  assert.equal(login.status, 200, JSON.stringify(login.body));
  return login.body.accessToken;
}

async function paidOrder(api, parties, quantity = 1) {
  const order = await api('POST', '/orders', {
    token: parties.buyerToken,
    body: { inventoryItemId: parties.itemId, quantity, shippingAddress: ADDRESS },
  });
  assert.equal(order.status, 201, JSON.stringify(order.body));
  const id = order.body.order.id;
  const intent = await api('POST', '/payments/intent', {
    token: parties.buyerToken,
    body: { orderId: id },
  });
  assert.ok([200, 201].includes(intent.status), JSON.stringify(intent.body));
  const pid = intent.body.payment.id;
  const sim = await api('POST', `/payments/${pid}/simulate`, { token: parties.buyerToken, body: { outcome: 'captured' } });
  assert.equal(sim.status, 200, JSON.stringify(sim.body));
  return { orderId: id, paymentId: pid };
}

// ── 1. register / login / logout ──────────────────────────────────────────
test('write flow: register, duplicate email, login, session, logout', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const email = uniqueEmail('wf-reg');
    const reg = await api('POST', '/auth/register', { body: { email, password: 'BuyerPass123!', name: 'Write Flow Buyer', role: 'BUYER' } });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    assert.ok(reg.body.accessToken && reg.body.refreshToken, 'register returns a token pair');

    const dup = await api('POST', '/auth/register', { body: { email, password: 'BuyerPass123!', name: 'Again', role: 'BUYER' } });
    assert.equal(dup.status, 409, 'a duplicate email is refused');

    const weak = await api('POST', '/auth/register', { body: { email: uniqueEmail('wf-weak'), password: '123', name: 'Weak', role: 'BUYER' } });
    assert.equal(weak.status, 400, 'a weak password is refused');

    const wrong = await api('POST', '/auth/login', { body: { email, password: 'NopePass123!' } });
    assert.equal(wrong.status, 401);

    const login = await api('POST', '/auth/login', { body: { email, password: 'BuyerPass123!' } });
    assert.equal(login.status, 200, JSON.stringify(login.body));
    const token = login.body.accessToken;

    const me = await api('GET', '/auth/me', { token });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, email);

    const out = await api('POST', '/auth/logout', { token, body: { refreshToken: login.body.refreshToken } });
    assert.equal(out.status, 200);
    const after = await api('GET', '/auth/me', { token });
    assert.equal(after.status, 401, 'the access token stops working after logout');
    const refresh = await api('POST', '/auth/refresh', { body: { refreshToken: login.body.refreshToken } });
    assert.equal(refresh.status, 401, 'the refresh token stops working after logout');
  } finally {
    await close();
  }
});

// ── 2. email confirmation ─────────────────────────────────────────────────
test('write flow: email confirmation verifies the account once', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const email = uniqueEmail('wf-verify');
    const reg = await api('POST', '/auth/register', { body: { email, password: 'BuyerPass123!', name: 'Verify Me', role: 'BUYER' } });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    const userId = reg.body.user.id;

    const readVerified = async () => (await prisma.$queryRawUnsafe(
      'SELECT "emailVerifiedAt" FROM "User" WHERE "id" = $1 LIMIT 1', userId))[0].emailVerifiedAt;
    assert.ok(!(await readVerified()), 'a new account starts unconfirmed');

    const { token } = emailVerificationService.issue(userId);
    const ok = await api('POST', '/auth/verify-email', { body: { token } });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
    assert.equal(ok.body.alreadyVerified, false);

    assert.ok(await readVerified(), 'the confirmation is written on the account');

    const again = await api('POST', '/auth/verify-email', { body: { token } });
    assert.equal(again.status, 200);
    assert.equal(again.body.alreadyVerified, true, 'a second confirmation says already confirmed');

    const bad = await api('POST', '/auth/verify-email', { body: { token: 'not-a-real-token' } });
    assert.equal(bad.status, 400, 'a forged token is refused');
  } finally {
    await close();
  }
});

// ── 3. password reset ─────────────────────────────────────────────────────
test('write flow: password reset sets a new password and kills old sessions', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const email = uniqueEmail('wf-reset');
    const reg = await api('POST', '/auth/register', { body: { email, password: 'BuyerPass123!', name: 'Reset Me', role: 'BUYER' } });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    const userId = reg.body.user.id;
    const oldRefresh = reg.body.refreshToken;

    const forgot = await api('POST', '/auth/forgot-password', { body: { email } });
    assert.equal(forgot.status, 200, 'forgot-password answers without saying whether the account exists');
    const unknown = await api('POST', '/auth/forgot-password', { body: { email: uniqueEmail('wf-nobody') } });
    assert.equal(unknown.status, forgot.status, 'unknown addresses get the same answer');

    const { token } = await passwordResetService.issue(userId);
    const reset = await api('POST', '/auth/reset-password', { body: { token, password: 'NewPass123!' } });
    assert.equal(reset.status, 200, JSON.stringify(reset.body));

    const oldLogin = await api('POST', '/auth/login', { body: { email, password: 'BuyerPass123!' } });
    assert.equal(oldLogin.status, 401, 'the old password stops working');
    const newLogin = await api('POST', '/auth/login', { body: { email, password: 'NewPass123!' } });
    assert.equal(newLogin.status, 200, 'the new password works');

    const reuse = await api('POST', '/auth/reset-password', { body: { token, password: 'AnotherPass123!' } });
    assert.equal(reuse.status, 400, 'a reset token is single use');

    const staleRefresh = await api('POST', '/auth/refresh', { body: { refreshToken: oldRefresh } });
    assert.equal(staleRefresh.status, 401, 'a password change ends the old session');
  } finally {
    await close();
  }
});

// ── 4. cart ───────────────────────────────────────────────────────────────
test('write flow: cart add, update, stock guard, remove', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 5, unitPrice: 1000 });

    const add = await api('PUT', '/commerce/cart/items', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: 2 } });
    assert.equal(add.status, 200, JSON.stringify(add.body));

    let cart = await api('GET', '/commerce/cart', { token: p.buyerToken });
    assert.equal(cart.status, 200);
    assert.equal(cart.body.items.length, 1);
    assert.equal(cart.body.items[0].quantity, 2);

    const overStock = await api('PUT', '/commerce/cart/items', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: 99 } });
    assert.equal(overStock.status, 400, 'quantity above stock is refused');

    const negative = await api('PUT', '/commerce/cart/items', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: -1 } });
    assert.equal(negative.status, 400, 'a negative quantity is refused');

    const update = await api('PUT', '/commerce/cart/items', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: 3 } });
    assert.equal(update.status, 200);
    cart = await api('GET', '/commerce/cart', { token: p.buyerToken });
    assert.equal(cart.body.items[0].quantity, 3);

    const remove = await api('DELETE', `/commerce/cart/items/${p.itemId}`, { token: p.buyerToken });
    assert.equal(remove.status, 200);
    cart = await api('GET', '/commerce/cart', { token: p.buyerToken });
    assert.equal(cart.body.items.length, 0);

    const removeAgain = await api('DELETE', `/commerce/cart/items/${p.itemId}`, { token: p.buyerToken });
    assert.equal(removeAgain.status, 404, 'removing a line twice says it is not there');

    const other = await api('GET', '/commerce/cart', { token: p.sellerToken });
    assert.ok([200, 403].includes(other.status), 'a seller cart is either empty or refused, never another account cart');
  } finally {
    await close();
  }
});

// ── 5. wishlist ───────────────────────────────────────────────────────────
test('write flow: wishlist add, duplicate, remove', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 3, unitPrice: 500 });
    const add = await api('PUT', '/commerce/wishlist/items', { token: p.buyerToken, body: { inventoryItemId: p.itemId } });
    assert.ok([200, 201].includes(add.status), JSON.stringify(add.body));
    const dup = await api('PUT', '/commerce/wishlist/items', { token: p.buyerToken, body: { inventoryItemId: p.itemId } });
    assert.ok([200, 201, 409].includes(dup.status));
    const list = await api('GET', '/commerce/wishlist', { token: p.buyerToken });
    assert.equal(list.status, 200);
    assert.equal(list.body.items.length, 1, 'the same listing is saved once');
    const del = await api('DELETE', `/commerce/wishlist/items/${p.itemId}`, { token: p.buyerToken });
    assert.ok([200, 204].includes(del.status));
    const after = await api('GET', '/commerce/wishlist', { token: p.buyerToken });
    assert.equal(after.body.items.length, 0);
  } finally {
    await close();
  }
});

// ── 6. address on the order ───────────────────────────────────────────────
test('write flow: a delivery address is required and is stored on the order', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 5, unitPrice: 1000 });

    const missing = await api('POST', '/orders', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: 1 } });
    assert.equal(missing.status, 400, 'an order without an address is refused');

    const short = await api('POST', '/orders', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: 1, shippingAddress: 'short' } });
    assert.equal(short.status, 400, 'a too-short address is refused');

    const ok = await api('POST', '/orders', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: 1, shippingAddress: ADDRESS } });
    assert.equal(ok.status, 201, JSON.stringify(ok.body));
    const row = await prisma.order.findUnique({ where: { id: ok.body.order.id } });
    assert.equal(row.shippingAddress, ADDRESS, 'the address is stored on the order');
  } finally {
    await close();
  }
});

// ── 7. product image upload ───────────────────────────────────────────────
test('write flow: product image upload answers cleanly without a media account', async () => {
  const { baseUrl, close } = await ctx();
  try {
    const api = makeApi(baseUrl);
    const p = await seedParties(api, { quantity: 2, unitPrice: 100 });
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const form = new FormData();
    form.append('images', new Blob([png], { type: 'image/png' }), 'pixel.png');
    const res = await fetch(`${baseUrl}/assets/products/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${p.sellerToken}` },
      body: form,
    });
    const body = await res.text();
    assert.notEqual(res.status, 500, `upload must not crash: ${res.status} ${body.slice(0, 200)}`);
    assert.ok([200, 201, 400, 415, 503].includes(res.status), `unexpected upload status ${res.status}: ${body.slice(0, 200)}`);
    if (res.status === 503) {
      assert.match(body, /configur|cloudinary|upload/i, 'a missing media account is explained, not silent');
    }
  } finally {
    await close();
  }
});

// ── 8. checkout: order totals, stock, idempotency ─────────────────────────
test('write flow: checkout prices the order, moves stock and is idempotent', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 5, unitPrice: 1000 });
    const before = await prisma.inventoryItem.findUnique({ where: { id: p.itemId } });

    const key = `wf-order-${Date.now()}`;
    const order = await api('POST', '/orders', {
      token: p.buyerToken,
      body: { inventoryItemId: p.itemId, quantity: 2, shippingAddress: ADDRESS },
      origin: undefined,
    });
    assert.equal(order.status, 201, JSON.stringify(order.body));
    assert.equal(Number(order.body.order.totalAmount), 2000, 'the total is unitPrice x quantity');

    const after = await prisma.inventoryItem.findUnique({ where: { id: p.itemId } });
    assert.equal(after.quantity, before.quantity - 2, 'stock moves down by the ordered quantity');

    const again = await api('POST', '/orders', {
      token: p.buyerToken,
      body: { inventoryItemId: p.itemId, quantity: 2, shippingAddress: ADDRESS },
      origin: undefined,
    });
    assert.equal(again.status, 201);
    assert.notEqual(again.body.order.id, order.body.order.id, 'a fresh checkout without an idempotency key is a new order');
  } finally {
    await close();
  }
});

test('write flow: the same Idempotency-Key places one order', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 5, unitPrice: 1000 });
    const key = `wf-idem-${Date.now()}`;
    const send = () => fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.buyerToken}`, 'Idempotency-Key': key },
      body: JSON.stringify({ inventoryItemId: p.itemId, quantity: 1, shippingAddress: ADDRESS }),
    });
    const first = await send();
    const firstBody = await first.json();
    assert.equal(first.status, 201, JSON.stringify(firstBody));
    const second = await send();
    const secondBody = await second.json();
    assert.equal(second.status, 201, JSON.stringify(secondBody));
    assert.equal(secondBody.order.id, firstBody.order.id, 'the same key returns the same order');
    const count = await prisma.order.count({ where: { id: firstBody.order.id } });
    assert.equal(count, 1);
    const rows = await prisma.order.count({ where: { inventoryItemId: p.itemId } });
    assert.equal(rows, 1, 'only one order row exists for the key');
  } finally {
    await close();
  }
});

// ── 9. RFQ -> offer -> order ──────────────────────────────────────────────
test('write flow: RFQ, seller offer, buyer acceptance creates the order', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 10, unitPrice: 1000 });

    const rfq = await api('POST', '/rfqs', {
      token: p.buyerToken,
      body: { inventoryItemId: p.itemId, quantity: 4, requestedPrice: 900 },
    });
    assert.equal(rfq.status, 201, JSON.stringify(rfq.body));
    const rfqId = rfq.body.rfq.id || rfq.body.rfqId || (rfq.body.data && rfq.body.data.id);
    assert.ok(rfqId, 'an RFQ id comes back');

    const offer = await api('POST', '/offers', { token: p.sellerToken, body: { rfqId, amount: 950, quantity: 4 } });
    assert.equal(offer.status, 201, JSON.stringify(offer.body));
    const offerId = offer.body.offer.id || offer.body.offerId;

    const accept = await api('POST', `/offers/${offerId}/accept`, {
      token: p.buyerToken,
      body: { shippingAddress: ADDRESS },
    });
    assert.ok([200, 201].includes(accept.status), JSON.stringify(accept.body));
    const orderId = accept.body.order && accept.body.order.id;
    assert.ok(orderId, 'accepting an offer creates the order');
    const row = await prisma.order.findUnique({ where: { id: orderId } });
    assert.equal(Number(row.totalAmount), 3800, 'the order is priced at the accepted offer (950 x 4)');

    const acceptAgain = await api('POST', `/offers/${offerId}/accept`, { token: p.buyerToken, body: { shippingAddress: ADDRESS } });
    assert.ok([200, 201, 409].includes(acceptAgain.status), 'a second accept does not create a second order');
    const orders = await prisma.order.count({ where: { inventoryItemId: p.itemId } });
    assert.equal(orders, 1, 'one order exists after a repeated accept');
  } finally {
    await close();
  }
});

// M1, as the desk defined it: a request may be raised for any quantity, but nothing may commit to
// more units than the listing holds. The seller's quote is refused at the quote, with the number
// available; accepting re-checks, because stock can fall between the quote and the acceptance.
test('write flow: an offer or an acceptance cannot commit to more units than are in stock', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 3, unitPrice: 1000 });

    // A request for more than the listing holds is allowed: it is a request, not a commitment.
    const rfq = await api('POST', '/rfqs', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: 99, requestedPrice: 900 } });
    assert.equal(rfq.status, 201, `an RFQ is a request and may ask for more than stock: ${JSON.stringify(rfq.body)}`);
    const rfqId = rfq.body.rfq.id;

    // The seller cannot quote for more than exists.
    const overOffer = await api('POST', '/offers', { token: p.sellerToken, body: { rfqId, amount: 950, quantity: 99 } });
    assert.equal(overOffer.status, 400, `an offer above stock must be refused: ${JSON.stringify(overOffer.body)}`);
    assert.match(String(overOffer.body.message), /Only 3 units available, this offer is for 99/, 'the refusal names the available quantity');

    // A quote within stock stands; then stock falls below it, and accepting is refused.
    const rfq2 = await api('POST', '/rfqs', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: 3, requestedPrice: 900 } });
    assert.equal(rfq2.status, 201, JSON.stringify(rfq2.body));
    const offer = await api('POST', '/offers', { token: p.sellerToken, body: { rfqId: rfq2.body.rfq.id, amount: 950, quantity: 3 } });
    assert.equal(offer.status, 201, JSON.stringify(offer.body));

    const secondBuyerEmail = uniqueEmail('wf-buyer2');
    const secondBuyer = await api('POST', '/auth/register', { body: { email: secondBuyerEmail, password: 'BuyerPass123!', name: 'Second Buyer', role: 'BUYER' } });
    assert.equal(secondBuyer.status, 201, JSON.stringify(secondBuyer.body));
    const firstOrder = await api('POST', '/orders', {
      token: secondBuyer.body.accessToken,
      body: { inventoryItemId: p.itemId, quantity: 2, shippingAddress: ADDRESS },
    });
    assert.equal(firstOrder.status, 201, JSON.stringify(firstOrder.body));

    const accept = await api('POST', `/offers/${offer.body.offer.id}/accept`, { token: p.buyerToken, body: { shippingAddress: ADDRESS } });
    assert.equal(accept.status, 409, `accepting more than is left must be refused: ${JSON.stringify(accept.body)}`);
    assert.match(String(accept.body.message), /only 1 unit left in stock, offer is for 3/i, 'the refusal names what is left');
    const orders = await prisma.order.count({ where: { inventoryItemId: p.itemId } });
    assert.equal(orders, 1, 'only the buyer who could be served has an order');
  } finally {
    await close();
  }
});

// ── 10. payments ──────────────────────────────────────────────────────────
test('write flow: payment capture secures escrow', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 5, unitPrice: 1000 });
    const { orderId, paymentId } = await paidOrder(api, p, 2);

    const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
    // A captured payment is held in escrow, not paid out to the seller: the money is the platform's
    // until the buyer releases it after delivery.
    assert.ok(['HELD', 'PAID'].includes(payment.status), `payment status is ${payment.status}`);
    assert.equal(Number(payment.amount), 2000);

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    assert.equal(order.escrowStatus && String(order.escrowStatus) !== 'ESCROW_PENDING', true, `escrow is ${order.escrowStatus}`);
    assert.ok(['CONFIRMED', 'PROCESSING', 'PAID'].includes(order.status), `order status is ${order.status}`);
  } finally {
    await close();
  }
});

test('write flow: a failed payment is recorded and can be retried', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 5, unitPrice: 1000 });
    const order = await api('POST', '/orders', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: 1, shippingAddress: ADDRESS } });
    const orderId = order.body.order.id;

    const intent = await api('POST', '/payments/intent', { token: p.buyerToken, body: { orderId } });
    assert.ok([200, 201].includes(intent.status), JSON.stringify(intent.body));
    const first = intent.body.payment.id;

    const fail = await api('POST', `/payments/${first}/simulate`, { token: p.buyerToken, body: { outcome: 'failed' } });
    assert.equal(fail.status, 200, JSON.stringify(fail.body));
    const failed = await prisma.payment.findUnique({ where: { id: first } });
    assert.equal(failed.status, 'FAILED', `failed payment reads ${failed.status}`);
    const afterFail = await prisma.order.findUnique({ where: { id: orderId } });
    assert.ok(!afterFail.escrowSecured, 'a failed payment secures no escrow');

    const retry = await api('POST', '/payments/intent', { token: p.buyerToken, body: { orderId } });
    assert.ok([200, 201].includes(retry.status), `a retry after a failed payment must be allowed: ${JSON.stringify(retry.body)}`);
    const second = retry.body.payment.id;
    const sim = await api('POST', `/payments/${second}/simulate`, { token: p.buyerToken, body: { outcome: 'captured' } });
    assert.equal(sim.status, 200, JSON.stringify(sim.body));
    const paid = await prisma.payment.findUnique({ where: { id: second } });
    assert.ok(['HELD', 'PAID'].includes(paid.status), `the retry settles: ${paid.status}`);
    const rows = await prisma.payment.count({ where: { orderId } });
    assert.equal(rows, 1, 'the retry reuses the failed payment row instead of piling up new ones');
  } finally {
    await close();
  }
});

test('write flow: admin refund marks the payment refunded and a buyer cannot', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 5, unitPrice: 1000 });
    const { paymentId } = await paidOrder(api, p, 1);

    const buyerTry = await api('POST', `/payments/${paymentId}/refund`, { token: p.buyerToken, body: { reason: 'Buyer asked' } });
    assert.equal(buyerTry.status, 403, 'a buyer cannot refund their own payment');

    const admin = await makeAdmin(api);
    const refund = await api('POST', `/payments/${paymentId}/refund`, { token: admin, body: { reason: 'Goods returned damaged, refund approved' } });
    assert.ok([200, 201].includes(refund.status), JSON.stringify(refund.body));
    const row = await prisma.payment.findUnique({ where: { id: paymentId } });
    assert.match(String(row.status), /REFUND/, `payment status after refund is ${row.status}`);

    const again = await api('POST', `/payments/${paymentId}/refund`, { token: admin, body: { reason: 'Second attempt' } });
    assert.ok([200, 409].includes(again.status), `a second refund must not double-refund: ${again.status}`);
  } finally {
    await close();
  }
});

test('write flow: escrow cannot be released before delivery', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 5, unitPrice: 1000 });
    const { paymentId } = await paidOrder(api, p, 1);
    const release = await api('POST', `/payments/${paymentId}/release`, { token: p.buyerToken, body: {} });
    assert.ok(release.status >= 400, `releasing before delivery must be refused, got ${release.status}: ${JSON.stringify(release.body)}`);
  } finally {
    await close();
  }
});

// ── 11. dispatch ──────────────────────────────────────────────────────────
test('write flow: a paid order can be dispatched, an unpaid one cannot, and the buyer cannot dispatch', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 10, unitPrice: 1000 });

    const paid = await paidOrder(api, p, 1);
    const ship = await api('PATCH', `/orders/${paid.orderId}/status`, { token: p.sellerToken, body: { status: 'IN_TRANSIT' } });
    assert.equal(ship.status, 200, JSON.stringify(ship.body));
    const shipped = await prisma.order.findUnique({ where: { id: paid.orderId } });
    assert.equal(shipped.status, 'IN_TRANSIT');

    const buyerShip = await api('PATCH', `/orders/${paid.orderId}/status`, { token: p.buyerToken, body: { status: 'DELIVERED' } });
    assert.ok(buyerShip.status >= 400, 'the buyer cannot move the order status');

    const unpaid = await api('POST', '/orders', { token: p.buyerToken, body: { inventoryItemId: p.itemId, quantity: 1, shippingAddress: ADDRESS } });
    const unpaidId = unpaid.body.order.id;
    const unpaidShip = await api('PATCH', `/orders/${unpaidId}/status`, { token: p.sellerToken, body: { status: 'IN_TRANSIT' } });
    assert.ok(unpaidShip.status >= 400, `an unpaid order must not be dispatched, got ${unpaidShip.status}: ${JSON.stringify(unpaidShip.body)}`);
    const still = await prisma.order.findUnique({ where: { id: unpaidId } });
    assert.notEqual(still.status, 'IN_TRANSIT', 'the unpaid order stays unshipped');
  } finally {
    await close();
  }
});

// ── 12. dispute ───────────────────────────────────────────────────────────
test('write flow: a dispute is raised once, noted, and resolved by the desk', async () => {
  const { baseUrl, close, api } = await ctx();
  try {
    const p = await seedParties(api, { quantity: 5, unitPrice: 1000 });
    const { orderId } = await paidOrder(api, p, 1);

    const raise = await api('POST', '/disputes', { token: p.buyerToken, body: { orderId, reason: 'DAMAGED', description: 'Two units arrived dented.' } });
    assert.equal(raise.status, 201, JSON.stringify(raise.body));
    const disputeId = raise.body.dispute && raise.body.dispute.id;
    assert.ok(disputeId, 'a dispute id comes back');

    const dup = await api('POST', '/disputes', { token: p.buyerToken, body: { orderId, reason: 'DAMAGED', description: 'Again.' } });
    assert.equal(dup.status, 409, 'a second open dispute on the same order is refused');

    const note = await api('POST', `/disputes/${disputeId}/notes`, { token: p.sellerToken, body: { body: 'Photos requested from the buyer.' } });
    assert.ok([200, 201].includes(note.status), JSON.stringify(note.body));

    const admin = await makeAdmin(api);
    let resolved = await api('PATCH', `/disputes/${disputeId}/resolve`, { token: admin, body: { outcome: 'BUYER_FAVOURED', resolution: 'Refund approved by the desk.' } });
    if (resolved.status === 400) {
      const allowed = String((resolved.body && resolved.body.message) || '').match(/one of ([A-Z_, ]+)/i);
      const first = allowed ? allowed[1].split(',')[0].trim() : null;
      assert.ok(first, `the refusal must name the allowed outcomes: ${JSON.stringify(resolved.body)}`);
      resolved = await api('PATCH', `/disputes/${disputeId}/resolve`, { token: admin, body: { outcome: first, resolution: 'Refund approved by the desk.' } });
    }
    assert.equal(resolved.status, 200, JSON.stringify(resolved.body));
    const row = await prisma.dispute.findUnique({ where: { id: disputeId } });
    assert.equal(row.status, 'RESOLVED');
  } finally {
    await close();
  }
});
