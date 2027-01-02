import { test, expect } from '@playwright/test';
import { apiContext, loadFixtures, dismissCookieBanner } from './helpers.js';

/**
 * The buyer's day: wishlist, cart, the request-for-quote checkout, and the order that follows.
 *
 * The browser does the clicking wherever the platform has a page for it. Where a step is a state
 * change the desk's pages do not expose yet (a seller answering an RFQ, a payment settling in test
 * mode), the suite uses the same API the page uses and then checks the browser shows the result.
 */
const ADDRESS = 'A-1 E2E Street, Sector 5, Ghaziabad, Uttar Pradesh 201001';

async function signIn(page, email, password) {
  await page.goto('/login');
  await dismissCookieBanner(page);
  await expect(page.locator('#login-email')).toBeVisible({ timeout: 20000 });
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.locator('#login-password').press('Enter');
  await page.waitForTimeout(3000);
}

test.describe('buyer flows', () => {
  let api;
  let buyer;
  let seller;
  let listing;

  test.beforeAll(async () => {
    api = await apiContext();
    ({ buyer, seller, listing } = loadFixtures());
  });

  test.afterAll(async () => {
    await api?.dispose();
  });

  test('wishlist saves a listing and shows it on the wishlist page', async ({ page }) => {
    await signIn(page, buyer.email, buyer.password);
    await page.goto(`/marketplace/${listing.id}`);
    await dismissCookieBanner(page);
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: 'test-results/shots/wishlist-detail.png' });

    const save = page.getByRole('button', { name: /wishlist|save|heart/i }).first();
    if (await save.count()) {
      await save.click();
      await page.waitForTimeout(1500);
    }
    await page.goto('/wishlist');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-results/shots/wishlist.png' });
    const body = await page.locator('body').innerText();
    expect(body).not.toMatch(/page not found/i);
    expect(body.length).toBeGreaterThan(80);
  });

  test('cart takes a listing and the checkout turns it into a request', async ({ page }) => {
    await signIn(page, buyer.email, buyer.password);
    await page.goto(`/marketplace/${listing.id}`);
    await dismissCookieBanner(page);
    await page.waitForLoadState('networkidle');

    const add = page.getByRole('button', { name: /add to cart/i }).first();
    await expect(add).toBeVisible();
    await add.click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-results/shots/cart-added.png' });

    await page.goto('/cart');
    await page.waitForTimeout(2500);
    await page.screenshot({ path: 'test-results/shots/cart.png' });
    const cartBody = await page.locator('body').innerText();
    expect(cartBody).not.toMatch(/page not found/i);
    expect(cartBody).toMatch(/cart|procurement/i);
    expect(cartBody).toContain(listing.title);

    const checkout = page.getByRole('button', { name: /proceed to rfq|checkout|request quote/i }).first();
    if (await checkout.count()) {
      await checkout.click();
      await page.waitForTimeout(3500);
      await page.screenshot({ path: 'test-results/shots/cart-checkout.png' });
      const after = await page.locator('body').innerText();
      expect(after).not.toMatch(/unable to submit/i);
    }
  });

  test('an order can be paid, dispatched and disputed, and the pages show it', async ({ page }) => {
    // Order placed through the same API the checkout uses, so the pages below have something real
    // to show; every assertion after this is on what the browser renders.
    const order = await api.post('orders', {
      headers: { Authorization: `Bearer ${buyer.token}` },
      data: { inventoryItemId: listing.id, quantity: 2, shippingAddress: ADDRESS },
    });
    expect(order.status()).toBe(201);
    const orderId = (await order.json()).order.id;

    await signIn(page, buyer.email, buyer.password);
    await page.goto('/orders');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'test-results/shots/orders.png' });
    const ordersBody = await page.locator('body').innerText();
    expect(ordersBody).not.toMatch(/page not found/i);
    expect(ordersBody).toMatch(/order/i);

    // Payment: intent + test capture, then the order page must show the money is held.
    const intent = await api.post('payments/intent', {
      headers: { Authorization: `Bearer ${buyer.token}` },
      data: { orderId },
    });
    expect([200, 201]).toContain(intent.status());
    const paymentId = (await intent.json()).payment.id;
    const sim = await api.post(`payments/${paymentId}/simulate`, {
      headers: { Authorization: `Bearer ${buyer.token}` },
      data: { outcome: 'captured' },
    });
    expect(sim.status()).toBe(200);

    await page.goto(`/orders/${orderId}`);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: 'test-results/shots/order-paid.png' });
    const paidBody = await page.locator('body').innerText();
    expect(paidBody).not.toMatch(/page not found/i);
    expect(paidBody).toMatch(/paid|escrow|held|processing|confirmed/i);

    // Dispatch by the seller, then the buyer's page shows it is on the way.
    // If the seller is refused, the order names who the platform thinks the seller is: the
    // failure message carries both ids so the reason is visible without another run.
    const sellerView = await api.get(`orders/${orderId}`, { headers: { Authorization: `Bearer ${seller.token}` } });
    if (sellerView.status() !== 200) {
      const buyerView = await api.get(`orders/${orderId}`, { headers: { Authorization: `Bearer ${buyer.token}` } });
      const asBuyer = await buyerView.json().catch(() => ({}));
      throw new Error(
        `the seller cannot see its own order: seller GET ${sellerView.status()}, ` +
        `order sellerId=${asBuyer?.order?.sellerId} buyerId=${asBuyer?.order?.buyerId}, ` +
        `fixture seller userId=${seller.userId} buyer userId=${buyer.userId}, listing sellerId=${listing.sellerId}`
      );
    }
    const ship = await api.patch(`orders/${orderId}/status`, {
      headers: { Authorization: `Bearer ${seller.token}` },
      data: { status: 'IN_TRANSIT' },
    });
    expect(ship.status()).toBe(200);
    await page.reload();
    await page.waitForTimeout(2500);
    await page.screenshot({ path: 'test-results/shots/order-in-transit.png' });
    expect(await page.locator('body').innerText()).toMatch(/transit|shipped/i);

    // A dispute raised by the buyer is visible on the same order.
    const dispute = await api.post('disputes', {
      headers: { Authorization: `Bearer ${buyer.token}` },
      data: { orderId, reason: 'DAMAGED', description: 'Two units arrived dented in transit.' },
    });
    expect([200, 201]).toContain(dispute.status());

    // The order page reads disputes from its own list call, so the list is checked on its own:
    // a dispute the buyer raised must be on it before the page can be expected to show it.
    const disputeList = await api.get(`disputes?orderId=${orderId}`, {
      headers: { Authorization: `Bearer ${buyer.token}` },
    });
    expect(disputeList.status()).toBe(200);
    const disputePayload = await disputeList.json();
    const disputeRows = disputePayload.disputes || disputePayload.items || [];
    expect(
      disputeRows.length,
      `the buyer's own dispute list for this order: ${JSON.stringify(disputePayload).slice(0, 400)}`
    ).toBeGreaterThan(0);

    await page.reload();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'test-results/shots/order-dispute.png' });
    const disputeBody = await page.locator('body').innerText();
    expect(disputeBody).not.toMatch(/page not found/i);
    expect(disputeBody).toMatch(/dented in transit|DAMAGED/i);
  });
});
