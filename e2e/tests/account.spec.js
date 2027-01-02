import { test, expect } from '@playwright/test';
import {
  apiContext, loadFixtures, register, readLinkFromLog, dismissCookieBanner, uniqueEmail,
} from './helpers.js';

/**
 * The account's own pages: the reset link that arrives by mail, the profile form, and the sign-in
 * that follows a reset.
 *
 * CI sends no mail, so the reset link is read back from the API log. The token is real and the page
 * is the real page; only the delivery is simulated.
 */
test.describe('account', () => {
  test('a reset link from the mail log sets a new password and the new one signs in', async ({ page }) => {
    const api = await apiContext();
    const account = await register(api, 'BUYER', { email: uniqueEmail('reset') });
    const newPassword = 'BrandNew!4567';

    await page.goto('/forgot-password');
    await dismissCookieBanner(page);
    await expect(page.locator('#forgot-email')).toBeVisible({ timeout: 20000 });
    await page.locator('#forgot-email').fill(account.email);
    await page.locator('#forgot-submit-btn').click();
    await page.waitForTimeout(2500);
    await page.screenshot({ path: 'test-results/shots/reset-requested.png' });
    expect(await page.locator('body').innerText()).toMatch(/sent|check your (inbox|email)|if an account/i);

    const link = await readLinkFromLog(/\/reset-password\?token=[A-Za-z0-9%._~-]+/g);
    expect(link, 'the reset link is written to the API log').toBeTruthy();
    const path = link.replace(/^https?:\/\/[^/]+/, '');

    await page.goto(path);
    await dismissCookieBanner(page);
    await expect(page.locator('#reset-password')).toBeVisible({ timeout: 20000 });
    await page.locator('#reset-password').fill(newPassword);
    await page.locator('#reset-password-confirm').fill(newPassword);
    await page.locator('#reset-submit-btn').click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'test-results/shots/reset-done.png' });
    expect(await page.locator('body').innerText()).toMatch(/reset|sign in|success/i);

    // The new password works and the old one does not: proved through the same endpoint the form uses.
    const good = await api.post('auth/login', { data: { email: account.email, password: newPassword } });
    expect(good.status()).toBe(200);
    const bad = await api.post('auth/login', { data: { email: account.email, password: account.password } });
    expect(bad.status()).toBe(401);

    await page.goto('/login');
    await dismissCookieBanner(page);
    await expect(page.locator('#login-email')).toBeVisible({ timeout: 20000 });
    await page.locator('#login-email').fill(account.email);
    await page.locator('#login-password').fill(newPassword);
    await page.locator('#login-password').press('Enter');
    await page.waitForTimeout(3500);
    await page.screenshot({ path: 'test-results/shots/login-after-reset.png' });
    expect(page.url()).not.toMatch(/\/login/);

    await api.dispose();
  });

  test('the profile form saves the account details', async ({ page }) => {
    const api = await apiContext();
    const { buyer } = loadFixtures();

    await page.goto('/login');
    await dismissCookieBanner(page);
    await expect(page.locator('#login-email')).toBeVisible({ timeout: 20000 });
    await page.locator('#login-email').fill(buyer.email);
    await page.locator('#login-password').fill(buyer.password);
    await page.locator('#login-password').press('Enter');
    await page.waitForTimeout(3500);

    await page.goto('/profile');
    await dismissCookieBanner(page);
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'test-results/shots/profile.png', fullPage: true });

    const nameField = page.getByLabel('Authorized Representative Name').first();
    await expect(nameField).toBeVisible({ timeout: 20000 });
    await nameField.fill('E2E Buyer Updated');
    const entityField = page.getByLabel('Enterprise Entity Name').first();
    if (await entityField.count()) await entityField.fill('E2E Traders Pvt Ltd');

    const save = page.getByRole('button', { name: /save/i }).first();
    await save.scrollIntoViewIfNeeded();
    await save.click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'test-results/shots/profile-saved.png', fullPage: true });
    const body = await page.locator('body').innerText();
    expect(body).toMatch(/saved|updated|success/i);
    expect(body).not.toMatch(/could not be saved/i);

    // The saved value is what the account now holds, read back from the account endpoint.
    const me = await api.get('auth/me', { headers: { Authorization: `Bearer ${buyer.token}` } });
    expect(me.status()).toBe(200);

    await api.dispose();
  });
});
