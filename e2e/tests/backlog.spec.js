import { test, expect } from '@playwright/test';
import { apiContext, loadFixtures, dismissCookieBanner, waitForField, register, createListing, uniqueWord } from './helpers.js';

/**
 * The four held backlog items that only show on a page: the cookie banner over the admin sidebar,
 * the cart counting units as items, the gate copy reading "a admin", and an admin landing in the
 * seller portal on /orders. L1 (blank name) and N1 (refresh rotation) are API behaviour and are
 * covered by server/tests/backlog-polish.test.mjs.
 */
async function adminSignIn(page, admin) {
  await page.goto('/admin-login');
  await dismissCookieBanner(page);
  await waitForField(page, 'input[type="email"]');
  await page.locator('input[type="email"]').first().fill(admin.email);
  await page.locator('input[type="password"]').first().fill(admin.password);
  await page.locator('input[type="password"]').first().press('Enter');
  await page.waitForTimeout(4000);
}

test('M2: the cookie banner does not cover the admin sidebar Sign Out at 1600px', async ({ page }) => {
  const { admin } = loadFixtures();
  await page.setViewportSize({ width: 1600, height: 900 });
  await adminSignIn(page, admin);
  await expect(page).toHaveURL(/\/admin/);
  await page.screenshot({ path: 'test-results/shots/backlog-admin-1600.png', fullPage: false });

  const signOut = page.locator('#admin-sidebar-signout-btn');
  await expect(signOut).toBeVisible();
  const banner = page.locator('text=/we use cookies|this site uses/i').first();
  const hasBanner = await banner.count();
  const signOutBox = await signOut.boundingBox();
  if (hasBanner) {
    const bannerBox = await banner.boundingBox();
    const bannerTop = bannerBox ? bannerBox.y : 900;
    expect(signOutBox.y + signOutBox.height, 'Sign Out sits above the banner').toBeLessThanOrEqual(bannerTop + 1);
  }
  // The button must also be clickable: the banner would swallow the click if it covered it.
  await signOut.click({ trial: true });
});

test('L2: the cart counts lines, not units', async ({ page }) => {
  // Its own buyer and listing: a cart belongs to the account, and the fixtures are shared with the
  // other specs, so putting five of their listing in the cart would change what they see.
  const api = await apiContext();
  const seller = await register(api, 'SELLER');
  const listing = await createListing(api, seller.token, { title: `E2E Cart Units ${uniqueWord()}`, quantity: 20, unitPrice: 400 });
  const buyer = await register(api, 'BUYER');

  await page.goto('/login');
  await dismissCookieBanner(page);
  await waitForField(page, '#login-email');
  await page.locator('#login-email').fill(buyer.email);
  await page.locator('#login-password').fill(buyer.password);
  await page.locator('#login-password').press('Enter');
  await page.waitForTimeout(3000);

  await page.goto(`/marketplace/${listing.id}`);
  await dismissCookieBanner(page);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /add to cart/i }).first().click();
  await page.waitForTimeout(1500);
  await page.goto('/cart');
  await page.waitForTimeout(2000);

  // Five of the one listing in the cart is still one item.
  const qty = page.locator('input[type="number"]').first();
  if (await qty.count()) {
    await qty.fill('5');
    await qty.press('Tab');
    await page.waitForTimeout(2000);
  }
  await page.screenshot({ path: 'test-results/shots/backlog-cart.png', fullPage: true });
  const body = await page.locator('body').innerText();
  console.log(`cart page says: ${(body.match(/[^\n]*Cart \([^\n]*/) || [''])[0]}`);
  expect(body).toMatch(/\(\s*1 item\s*\)/i);
  expect(body).not.toMatch(/\(\s*5 items\s*\)/i);
  await api.dispose();
});

test('L3 and N2: the gate copy reads "an admin" and an admin is sent to the desk orders', async ({ page }) => {
  const { admin } = loadFixtures();
  await adminSignIn(page, admin);

  await page.goto('/buyer-matching');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'test-results/shots/backlog-gate.png', fullPage: true });
  const gate = await page.locator('body').innerText();
  expect(gate).toMatch(/signed in as an admin/i);
  expect(gate).not.toMatch(/signed in as a admin/i);

  await page.goto('/orders');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/backlog-admin-orders.png', fullPage: true });
  expect(page.url()).toMatch(/\/admin\/orders$/);
  const desk = await page.locator('body').innerText();
  expect(desk).not.toMatch(/seller portal/i);
});
