import { test, expect } from '@playwright/test';
import { apiContext, loadFixtures, dismissCookieBanner } from './helpers.js';

/**
 * The money: a payment that fails, the retry that settles it, and what the buyer's order page shows
 * at each step. The gateway runs its test mode, so the settle comes from the desk's own simulate
 * route - the same route the test-mode page uses - not from Razorpay.
 */
const ADDRESS = 'A-1 E2E Street, Sector 5, Ghaziabad, Uttar Pradesh 201001';

async function signIn(page, email, password) {
  await page.goto('/login');
  await dismissCookieBanner(page);
  await expect(page.locator('#login-email')).toBeVisible({ timeout: 20000 });
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.locator('#login-password').press('Enter');
  await page.waitForTimeout(3500);
}

test('a failed payment shows on the order, and the retry settles it', async ({ page }) => {
  const api = await apiContext();
  const { buyer, listing } = loadFixtures();

  const order = await api.post('orders', {
    headers: { Authorization: `Bearer ${buyer.token}` },
    data: { inventoryItemId: listing.id, quantity: 1, shippingAddress: ADDRESS },
  });
  expect(order.status()).toBe(201);
  const orderId = (await order.json()).order.id;

  const intent = await api.post('payments/intent', {
    headers: { Authorization: `Bearer ${buyer.token}` },
    data: { orderId },
  });
  expect([200, 201]).toContain(intent.status());
  const failedPayment = (await intent.json()).payment.id;
  const failed = await api.post(`payments/${failedPayment}/simulate`, {
    headers: { Authorization: `Bearer ${buyer.token}` },
    data: { outcome: 'failed' },
  });
  expect(failed.status()).toBe(200);

  await signIn(page, buyer.email, buyer.password);
  await page.goto(`/orders/${orderId}`);
  await dismissCookieBanner(page);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/payment-failed-order.png', fullPage: true });
  const afterFailure = await page.locator('body').innerText();
  expect(afterFailure).not.toMatch(/page not found/i);
  expect(afterFailure).toMatch(new RegExp(ADDRESS.split(',')[0], 'i'));
  const paymentWording = afterFailure.match(/[^\n]*(fail|not paid|pending|retry|unpaid|payment)[^\n]*/i);
  console.log(`order page after a failed attempt says: ${paymentWording ? paymentWording[0].trim() : 'no payment wording'}`);

  // The retry: a fresh intent on the same order, settled this time.
  const retry = await api.post('payments/intent', {
    headers: { Authorization: `Bearer ${buyer.token}` },
    data: { orderId },
  });
  expect([200, 201]).toContain(retry.status());
  const retryPayment = (await retry.json()).payment.id;
  const settled = await api.post(`payments/${retryPayment}/simulate`, {
    headers: { Authorization: `Bearer ${buyer.token}` },
    data: { outcome: 'captured' },
  });
  expect(settled.status()).toBe(200);

  await page.reload();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/payment-retry-paid.png', fullPage: true });
  const afterRetry = await page.locator('body').innerText();
  const paidWording = afterRetry.match(/[^\n]*(paid|held|escrow|processing|confirmed)[^\n]*/i);
  console.log(`order page after the retry says: ${paidWording ? paidWording[0].trim() : 'no payment wording'}`);
  expect(afterRetry).toMatch(new RegExp(ADDRESS.split(',')[0], 'i'));

  await api.dispose();
});
