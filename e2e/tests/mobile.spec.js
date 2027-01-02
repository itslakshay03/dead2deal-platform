import { test, expect } from '@playwright/test';
import { apiContext, register, createListing, setGstRates, uniqueWord, dismissCookieBanner } from './helpers.js';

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
