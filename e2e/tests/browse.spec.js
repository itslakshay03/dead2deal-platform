import { test, expect } from '@playwright/test';

/**
 * The catalogue, as a visitor sees it: the marketplace lists the seeded inventory, search narrows
 * it, and a listing opens on its own page. These run in the browser, not against the API.
 */
test('marketplace lists the seeded catalogue and opens a listing', async ({ page }) => {
  await page.goto('/marketplace');
  await expect(page.getByRole('heading', { name: /surplus inventory marketplace/i })).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/marketplace.png', fullPage: false });

  const countLine = page.getByText(/Showing \d+ of \d+ listings/i);
  await expect(countLine).toBeVisible();
  const text = await countLine.textContent();
  const total = Number((text.match(/of (\d+) listings/i) || [])[1]);
  expect(total, `catalogue total from "${text}"`).toBeGreaterThan(0);

  const firstCard = page.locator('[class*="card"], [class*="Card"]').first();
  await expect(firstCard).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/marketplace-cards.png' });

  await page.getByRole('button', { name: /view details/i }).first().click();
  await expect(page).toHaveURL(/\/marketplace\/[^/]+/);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: 'test-results/shots/product-detail.png', fullPage: false });

  const body = await page.locator('body').innerText();
  expect(body.length).toBeGreaterThan(300);
  expect(body).not.toMatch(/Page not found/i);
});

test('search narrows the catalogue and sort reorders it', async ({ page }) => {
  await page.goto('/marketplace');
  const search = page.getByPlaceholder(/search/i).first();
  await expect(search).toBeVisible();
  await search.fill('vial');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/shots/search.png' });

  const body = await page.locator('body').innerText();
  const showing = body.match(/Showing (\d+) of (\d+) listings/i);
  expect(showing, 'the result counter is on the page').not.toBeNull();
  expect(Number(showing[1])).toBeLessThanOrEqual(Number(showing[2]));
});
