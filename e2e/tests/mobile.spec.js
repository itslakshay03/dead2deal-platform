import { test, expect } from '@playwright/test';

/**
 * The same catalogue at 390x844, the width the desk asked for: nothing may spill sideways and the
 * listing cards must still be readable.
 */
test('marketplace fits a 390px phone screen', async ({ page }) => {
  await page.goto('/marketplace');
  await expect(page.getByRole('heading', { name: /surplus inventory marketplace/i })).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/mobile-marketplace.png' });

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.innerWidth).toBe(390);
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 2);

  const body = await page.locator('body').innerText();
  expect(body).toMatch(/Showing \d+ of \d+ listings/i);

  await page.getByRole('button', { name: /view details/i }).first().click();
  await expect(page).toHaveURL(/\/marketplace\/[^/]+/);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: 'test-results/shots/mobile-product-detail.png' });
});
