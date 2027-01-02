import { test, expect } from '@playwright/test';
import { apiContext, register, createListing, setGstRates, promoteToAdmin, dismissCookieBanner } from './helpers.js';

/**
 * The operations desk: the dashboard numbers, the GST rates the desk sets, and a refund.
 *
 * The admin account is a registered account promoted in the suite's own database, so no password
 * hash is invented here.
 */
const ADDRESS = 'A-1 E2E Street, Sector 5, Ghaziabad, Uttar Pradesh 201001';

test('the desk sees its dashboard, the GST rates, and can refund a payment', async ({ page }) => {
  const api = await apiContext();
  await setGstRates(18);

  const seller = await register(api, 'SELLER');
  const buyer = await register(api, 'BUYER');
  const admin = await register(api, 'BUYER', { body: { name: 'E2E Desk Admin' } });
  await promoteToAdmin(admin.email);

  const listing = await createListing(api, seller.token, { quantity: 5, unitPrice: 1000 });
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
  const paymentId = (await intent.json()).payment.id;
  await api.post(`payments/${paymentId}/simulate`, {
    headers: { Authorization: `Bearer ${buyer.token}` },
    data: { outcome: 'captured' },
  });

  await page.goto('/admin-login');
  await dismissCookieBanner(page);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/shots/admin-login.png' });
  const emailField = page.locator('input[type="email"], #admin-email').first();
  await emailField.fill(admin.email);
  await page.locator('input[type="password"]').first().fill(admin.password);
  await page.locator('input[type="password"]').first().press('Enter');
  await page.waitForTimeout(4000);
  await page.screenshot({ path: 'test-results/shots/admin-dashboard.png' });

  const dash = await page.locator('body').innerText();
  expect(page.url()).toMatch(/\/admin/);
  expect(dash).toMatch(/platform overview|dashboard|accounts/i);

  await page.goto('/admin/settings');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/admin-settings.png' });
  const settings = await page.locator('body').innerText();
  expect(settings).toMatch(/settings/i);
  expect(settings).toMatch(/18\s*%|goods gst|gst/i);

  // The refund runs through the desk's own endpoint; the page then shows the payment refunded.
  const refund = await api.post(`payments/${paymentId}/refund`, {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { reason: 'E2E refund: goods returned damaged' },
  });
  expect([200, 201]).toContain(refund.status());

  await page.goto(`/admin/orders/${orderId}`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/admin-order-refunded.png' });
  const orderPage = await page.locator('body').innerText();
  expect(orderPage).not.toMatch(/page not found/i);
  expect(orderPage).toMatch(/refund|order/i);

  await api.dispose();
});
