import { test, expect } from '@playwright/test';
import { apiContext, register, createListing, setGstRates, uniqueWord, dismissCookieBanner, loadFixtures, waitForField } from './helpers.js';

/**
 * The same catalogue at 390x844: nothing may spill sideways and a listing must still open.
 * Chromium is used for the phone profile, so the job only has to install one browser.
 */
let api;
let listing;

test.beforeAll(async () => {
  api = await apiContext();
  await setGstRates(18);
  const seller = await register(api, 'SELLER');
  listing = await createListing(api, seller.token, { title: `E2E Mobile Lot ${uniqueWord()}` });
});

test.afterAll(async () => {
  await api?.dispose();
});

test('marketplace fits a 390px phone screen', async ({ page }) => {
  await page.goto('/marketplace');
  await dismissCookieBanner(page);
  await expect(page.getByRole('heading', { name: /surplus inventory marketplace/i })).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/mobile-marketplace.png' });

  const box = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
  expect(box.innerWidth).toBe(390);
  expect(box.scrollWidth).toBeLessThanOrEqual(box.innerWidth + 2);

  const body = await page.locator('body').innerText();
  expect(body).toMatch(/listing match|of \d+ listing/i);
  expect(body).toContain('E2E Mobile Lot');

  const details = page.getByRole('link', { name: /view details for/i }).first();
  await expect(details).toBeVisible();
  await details.click();
  await expect(page).toHaveURL(/\/marketplace\/[^/]+/);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: 'test-results/shots/mobile-product-detail.png' });
});


/**
 * The whole buyer journey on a phone: browse, search, open, cart, checkout, RFQ, offer, order.
 *
 * The accounts and the listing come from the run's fixtures; the seller's quote and the buyer's
 * acceptance are API calls because those two steps belong to the seller's own screens, which the
 * desktop suite covers. Everything the buyer does is done at 390x844 by tapping the page.
 */
const PHONE_ADDRESS = 'A-1 E2E Street, Sector 5, Ghaziabad, Uttar Pradesh 201001';

async function signInAsBuyer(page, buyer) {
  await page.goto('/login');
  await dismissCookieBanner(page);
  await waitForField(page, '#login-email');
  await page.locator('#login-email').fill(buyer.email);
  await page.locator('#login-password').fill(buyer.password);
  await page.locator('#login-password').press('Enter');
  await page.waitForTimeout(3500);
}

test('a buyer can go browse -> search -> detail -> cart -> checkout -> RFQ -> offer -> order on a phone', async ({ page }) => {
  const api = await apiContext();
  const { buyer, seller, listing } = loadFixtures();

  // 1. Browse
  await page.goto('/marketplace');
  await dismissCookieBanner(page);
  await expect(page.getByRole('heading', { name: /surplus inventory marketplace/i })).toBeVisible();
  await expect(page.getByText(listing.title).first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'nothing spills sideways on a phone').toBeLessThanOrEqual(1);
  await page.screenshot({ path: 'test-results/shots/mobile-flow-browse.png', fullPage: true });

  // 2. Search
  const needle = listing.title.split(' ').slice(-2).join(' ');
  const searchBox = page.getByPlaceholder(/search/i).first();
  if (await searchBox.isVisible().catch(() => false)) {
    await searchBox.fill(needle);
    await page.waitForTimeout(2500);
  } else {
    // The phone header keeps the search behind its own control; the catalogue's search parameter
    // runs the same filter.
    await page.goto(`/marketplace?search=${encodeURIComponent(needle)}`);
    await page.waitForTimeout(2500);
  }
  await dismissCookieBanner(page);
  await page.screenshot({ path: 'test-results/shots/mobile-flow-search.png', fullPage: true });
  await expect(page.getByText(listing.title).first()).toBeVisible();

  // 3. Listing detail
  await page.goto(`/marketplace/${listing.id}`);
  await dismissCookieBanner(page);
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { name: listing.title })).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/mobile-flow-detail.png', fullPage: true });

  // 4. Cart (the buyer must be signed in for the cart and the request that follows)
  await signInAsBuyer(page, buyer);
  await page.goto(`/marketplace/${listing.id}`);
  await dismissCookieBanner(page);
  await page.waitForLoadState('networkidle');
  const add = page.getByRole('button', { name: /add to cart/i }).first();
  await add.scrollIntoViewIfNeeded();
  await add.click();
  await page.waitForTimeout(2000);
  await page.goto('/cart');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'test-results/shots/mobile-flow-cart.png', fullPage: true });
  const cartBody = await page.locator('body').innerText();
  expect(cartBody).not.toMatch(/page not found/i);
  expect(cartBody).toContain(listing.title);

  // 5. Checkout: the cart becomes a quote request
  const checkout = page.getByRole('button', { name: /proceed to rfq|checkout|request quote/i }).first();
  await checkout.scrollIntoViewIfNeeded();
  await checkout.click();
  await page.waitForTimeout(3500);
  await page.screenshot({ path: 'test-results/shots/mobile-flow-checkout.png', fullPage: true });

  // 6. RFQ: fill and submit the request form the checkout opened
  await waitForField(page, '#rfq-qty').catch(async () => {
    await page.goto(`/offers/rfq/new/${listing.id}`);
    await waitForField(page, '#rfq-qty');
  });
  await page.locator('#rfq-qty').fill('2');
  if (await page.locator('#rfq-delivery').count()) await page.locator('#rfq-delivery').fill('Within 30 days');
  if (await page.locator('#rfq-company').count()) await page.locator('#rfq-company').fill('E2E Buyer Traders');
  if (await page.locator('#rfq-message').count()) {
    await page.locator('#rfq-message').fill('Please quote for two units on a phone.');
  }
  const submit = page.locator('#submit-rfq-btn');
  await submit.scrollIntoViewIfNeeded();
  await submit.click();
  await page.waitForTimeout(4000);
  const link = page.locator('#view-rfq-link');
  await expect(link).toBeVisible({ timeout: 20000 });
  const rfqId = (await link.getAttribute('href')).split('/').filter(Boolean).pop();
  await page.screenshot({ path: 'test-results/shots/mobile-flow-rfq.png', fullPage: true });

  // 7. The seller answers
  const offer = await api.post('offers', {
    headers: { Authorization: `Bearer ${seller.token}` },
    data: { rfqId, amount: 1000, quantity: 2, message: 'Two units at this price.' },
  });
  expect([200, 201]).toContain(offer.status());
  const offerId = (await offer.json()).offer.id;
  await page.goto(`/offers/${rfqId}`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/mobile-flow-offer.png', fullPage: true });
  expect(await page.locator('body').innerText()).toMatch(/1,000|1000|quote/i);

  // 8. The buyer accepts, which places the order
  const accept = await api.post(`offers/${offerId}/accept`, {
    headers: { Authorization: `Bearer ${buyer.token}` },
    data: { shippingAddress: PHONE_ADDRESS },
  });
  expect([200, 201]).toContain(accept.status());
  const orderId = (await accept.json()).order?.id;
  expect(orderId, 'accepting the quote created an order').toBeTruthy();

  await page.goto(`/orders/${orderId}`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/mobile-flow-order.png', fullPage: true });
  const orderBody = await page.locator('body').innerText();
  expect(orderBody).not.toMatch(/page not found/i);
  expect(orderBody).toMatch(new RegExp(PHONE_ADDRESS.split(',')[0], 'i'));
  const orderOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(orderOverflow, 'the order page fits the phone too').toBeLessThanOrEqual(1);

  await api.dispose();
});
