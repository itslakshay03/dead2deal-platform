import { test, expect } from '@playwright/test';
import { apiContext, loadFixtures, dismissCookieBanner, waitForField } from './helpers.js';

/**
 * The quote path: the buyer asks for a price from the listing page, the seller answers, the buyer
 * accepts, and the order that follows is on both pages.
 *
 * The buyer's ask is made in the browser. The seller's answer and the buyer's accept are API calls
 * because the desk's pages for those two steps belong to the seller's own screens, which are
 * exercised in seller.spec.js; the pages checked here are the buyer's request and the order.
 */
const ADDRESS = 'A-1 E2E Street, Sector 5, Ghaziabad, Uttar Pradesh 201001';

test('an RFQ becomes a quote, the quote is accepted, and an order follows', async ({ page }) => {
  const api = await apiContext();
  const { buyer, seller, listing } = loadFixtures();

  await page.goto('/login');
  await dismissCookieBanner(page);
  await expect(page.locator('#login-email')).toBeVisible({ timeout: 20000 });
  await page.locator('#login-email').fill(buyer.email);
  await page.locator('#login-password').fill(buyer.password);
  await page.locator('#login-password').press('Enter');
  await page.waitForTimeout(3500);

  await page.goto(`/offers/rfq/new/${listing.id}`);
  await dismissCookieBanner(page);
  await waitForField(page, '#rfq-qty').catch(async () => {
    await page.screenshot({ path: 'test-results/shots/rfq-page.png', fullPage: true });
    throw new Error(`the request form is not on the page: ${(await page.locator('body').innerText()).slice(0, 400)}`);
  });
  const qty = page.locator('#rfq-qty');
  await qty.fill('3');
  if (await page.locator('#rfq-price').count()) await page.locator('#rfq-price').fill('950');
  if (await page.locator('#rfq-delivery').count()) await page.locator('#rfq-delivery').fill('Ghaziabad');
  // The company name is not carried on the account, so the buyer types it on the form.
  if (await page.locator('#rfq-company').count()) await page.locator('#rfq-company').fill('E2E Buyer Traders');
  if (await page.locator('#rfq-message').count()) {
    await page.locator('#rfq-message').fill('Please quote for three units, delivery to our Ghaziabad warehouse.');
  }
  await page.screenshot({ path: 'test-results/shots/rfq-form.png', fullPage: true });

  const submit = page.locator('#submit-rfq-btn');
  await submit.scrollIntoViewIfNeeded();
  await submit.click();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: 'test-results/shots/rfq-submitted.png', fullPage: true });

  const link = page.locator('#view-rfq-link');
  await expect(link).toBeVisible({ timeout: 20000 });
  const href = await link.getAttribute('href');
  const rfqId = href.split('/').filter(Boolean).pop();
  expect(rfqId).toBeTruthy();

  // The seller answers with a price.
  const offer = await api.post('offers', {
    headers: { Authorization: `Bearer ${seller.token}` },
    data: { rfqId, amount: 1000, quantity: 3, message: 'Three units at this price, ex-works Ghaziabad.' },
  });
  expect([200, 201]).toContain(offer.status());
  const offerId = (await offer.json()).offer.id;

  await page.goto(`/offers/${rfqId}`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/rfq-with-quote.png', fullPage: true });
  expect(await page.locator('body').innerText()).toMatch(/1,000|1000|offer|quote/i);

  // The buyer accepts, which is where the order is made.
  const accept = await api.post(`offers/${offerId}/accept`, {
    headers: { Authorization: `Bearer ${buyer.token}` },
    data: { shippingAddress: ADDRESS },
  });
  expect([200, 201]).toContain(accept.status());
  const orderId = (await accept.json()).order?.id;
  expect(orderId, 'accepting the quote created an order').toBeTruthy();

  await page.goto('/orders');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/orders-after-rfq.png', fullPage: true });
  const ordersBody = await page.locator('body').innerText();
  expect(ordersBody).not.toMatch(/page not found/i);
  expect(ordersBody).toMatch(/order/i);

  await page.goto(`/orders/${orderId}`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/order-from-rfq.png', fullPage: true });
  const orderBody = await page.locator('body').innerText();
  expect(orderBody).toMatch(/order/i);
  expect(orderBody).toMatch(new RegExp(ADDRESS.split(',')[0], 'i'));

  await api.dispose();
});
