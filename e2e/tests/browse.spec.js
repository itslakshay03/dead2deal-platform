import { test, expect } from '@playwright/test';
import { apiContext, register, createListing, setGstRates, uniqueWord, dismissCookieBanner } from './helpers.js';

/**
 * The catalogue, as a visitor sees it.
 *
 * The CI database starts empty, so the suite puts one listing in through the API first and then
 * checks the browser shows it: list, search, open.
 */
let listing;
let api;

test.beforeAll(async () => {
  api = await apiContext();
  await setGstRates(18);
  const seller = await register(api, 'SELLER');
  listing = await createListing(api, seller.token, { title: `E2E Browse Lot ${uniqueWord()}`, quantity: 25, unitPrice: 1000 });
});

test.afterAll(async () => {
  await api?.dispose();
});

test('marketplace lists the catalogue and opens a listing', async ({ page }) => {
  await page.goto('/marketplace');
  await dismissCookieBanner(page);
  await expect(page.getByRole('heading', { name: /surplus inventory marketplace/i })).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/marketplace.png' });

  const countLine = page.getByText(/Showing \d+ of \d+ listings?/i);
  await expect(countLine).toBeVisible();
  const text = await countLine.textContent();
  const total = Number((text.match(/of (\d+) listings?/i) || [])[1]);
  expect(total, `catalogue total from "${text}"`).toBeGreaterThan(0);

  await expect(page.getByText(listing.title).first()).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/marketplace-cards.png' });

  const details = page.getByRole('link', { name: /view details for/i }).first();
  await expect(details).toBeVisible();
  await details.click();
  await expect(page).toHaveURL(/\/marketplace\/[^/]+/);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: 'test-results/shots/product-detail.png' });

  const body = await page.locator('body').innerText();
  expect(body.length).toBeGreaterThan(300);
  expect(body).not.toMatch(/Page not found/i);
});

test('search narrows the catalogue to the listing', async ({ page }) => {
  await page.goto('/marketplace');
  await dismissCookieBanner(page);
  const search = page.getByPlaceholder(/search/i).first();
  await expect(search).toBeVisible();
  const needle = listing.title.split(' ').slice(-2).join(' ');
  await search.fill(needle);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'test-results/shots/search.png' });

  const body = await page.locator('body').innerText();
  // The counter reads "N listing match" (or "of N listing") once a search is applied.
  const match = body.match(/(\d+) listing match/i) || body.match(/of (\d+) listing/i);
  expect(match, 'the result counter is on the page').not.toBeNull();
  expect(Number(match[1])).toBeGreaterThanOrEqual(1);
  expect(body).toContain('E2E Browse Lot');
});
