import { test, expect } from '@playwright/test';
import { uniqueEmail, readLinkFromLog, apiContext, dismissCookieBanner } from './helpers.js';

/**
 * Signing up, confirming the address and signing in, driven through the pages.
 *
 * CI sends no mail, so the confirmation link is read back from the API log (the server writes it
 * there when mail is not configured). The link itself is a real one; only delivery is skipped.
 */
test('a buyer can sign up and confirm the address', async ({ page }) => {
  const email = uniqueEmail('e2e-signup');
  const password = 'Passw0rd!123';

  await page.goto('/signup');
  await dismissCookieBanner(page);
  await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/signup.png' });

  // The page asks what the account is for first: two role cards, not the nav link of the same name.
  await page.locator('[class*="roleCards"]').getByText('Buy Inventory', { exact: true }).click();
  await expect(page.locator('#su-name')).toBeVisible();

  await page.locator('#su-name').fill('E2E Signup Buyer');
  await page.locator('#su-company').fill('E2E Signup Traders');
  await page.locator('#su-email').fill(email);
  await page.locator('#su-phone').fill('9876500001');
  await page.locator('#su-password').fill(password);
  await page.locator('#su-confirm').fill(password);
  const category = page.locator('#su-category');
  if (await category.count()) {
    const options = await category.locator('option').all();
    if (options.length > 1) await category.selectOption({ index: 1 });
  }
  const location = page.locator('#su-location');
  if (await location.count()) await location.fill('Ghaziabad, UP');
  const terms = page.locator('#su-terms');
  if (await terms.count()) await terms.check();

  await page.locator('#signup-submit-btn').click();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/signup-submitted.png' });

  const afterSubmit = await page.locator('body').innerText();
  expect(afterSubmit).not.toMatch(/something went wrong|could not create/i);

  // The confirmation link the server wrote to its log.
  const link = await readLinkFromLog(/https?:\/\/[^\s"']+\/verify-email\?token=[A-Za-z0-9._%+-]+/g);
  expect(link, 'the server wrote a confirmation link to its log').not.toBeNull();

  await page.goto(link);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/shots/email-verified.png' });
  const verified = await page.locator('body').innerText();
  expect(verified).toMatch(/confirm|verified/i);
});

test('an account signs in from the login page', async ({ page }) => {
  const api = await apiContext();
  const email = uniqueEmail('e2e-login');
  const password = 'Passw0rd!123';
  const reg = await api.post('auth/register', { data: { email, password, name: 'E2E Login Buyer', role: 'BUYER' } });
  expect(reg.status()).toBe(201);
  await api.dispose();

  await page.goto('/login');
  await dismissCookieBanner(page);
  await expect(page.locator('#login-email')).toBeVisible({ timeout: 20000 });
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.screenshot({ path: 'test-results/shots/login-filled.png' });
  await page.locator('#login-password').press('Enter');
  await page.waitForTimeout(3500);
  await page.screenshot({ path: 'test-results/shots/after-login.png' });

  const body = await page.locator('body').innerText();
  expect(body).not.toMatch(/invalid email or password/i);
  expect(page.url()).not.toMatch(/\/login$/);
});

test('a wrong password is refused in the browser', async ({ page }) => {
  const api = await apiContext();
  const email = uniqueEmail('e2e-wrongpw');
  await api.post('auth/register', { data: { email, password: 'Passw0rd!123', name: 'E2E Wrong', role: 'BUYER' } });
  await api.dispose();

  await page.goto('/login');
  await dismissCookieBanner(page);
  await expect(page.locator('#login-email')).toBeVisible({ timeout: 20000 });
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill('NotThePassword!1');
  await page.locator('#login-password').press('Enter');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'test-results/shots/login-wrong-password.png' });

  const body = await page.locator('body').innerText();
  expect(body).toMatch(/invalid|incorrect|wrong|failed/i);
  expect(page.url()).toMatch(/\/login/);
});
