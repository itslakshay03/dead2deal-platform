import { test, expect } from '@playwright/test';
import { apiContext, loadFixtures, dismissCookieBanner, uniqueWord } from './helpers.js';

/**
 * The seller's own desk: add a lot through the form, then edit it.
 *
 * Titles avoid runs of digits: the contact-details guard reads those as a phone number.
 */
async function signIn(page, email, password) {
  await page.goto('/login');
  await dismissCookieBanner(page);
  await expect(page.locator('#login-email')).toBeVisible({ timeout: 20000 });
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.locator('#login-password').press('Enter');
  await page.waitForTimeout(3500);
}

test('the seller adds a lot through the form and then edits it', async ({ page }) => {
  const api = await apiContext();
  const { seller } = loadFixtures();
  const title = `E2E form lot ${uniqueWord()}`;

  await signIn(page, seller.email, seller.password);
  await page.goto('/inventory/add');
  await dismissCookieBanner(page);
  await expect(page.locator('#prd-name')).toBeVisible({ timeout: 20000 });
  await page.screenshot({ path: 'test-results/shots/seller-add-start.png' });

  await page.locator('#prd-name').fill(title);
  await page.locator('#prd-category').selectOption({ label: 'Industrial Machinery' });
  if (await page.locator('#prd-location').count()) await page.locator('#prd-location').fill('Ghaziabad');
  if (await page.locator('#prd-desc').count()) {
    await page.locator('#prd-desc').fill('E2E lot created from the browser form: used press brake, working condition.');
  }

  // The form is a few steps; walk them until the submit button is the live one.
  for (let step = 0; step < 5; step += 1) {
    if (await page.locator('#qty-qty').count()) {
      await page.locator('#qty-qty').fill('10');
      if (await page.locator('#qty-moq').count()) await page.locator('#qty-moq').fill('1');
      if (await page.locator('#qty-price').count()) await page.locator('#qty-price').fill('1200');
    }
    await page.screenshot({ path: `test-results/shots/seller-add-step-${step}.png`, fullPage: true });
    const submit = page.locator('#form-submit-btn');
    if (await submit.count() && await submit.isVisible() && await submit.isEnabled()) {
      await submit.scrollIntoViewIfNeeded();
      await submit.click();
      break;
    }
    const next = page.locator('#form-next-btn');
    if (await next.count() && await next.isVisible()) {
      await next.scrollIntoViewIfNeeded();
      await next.click();
      await page.waitForTimeout(1200);
    } else {
      break;
    }
  }
  await page.waitForTimeout(4000);
  await page.screenshot({ path: 'test-results/shots/seller-add-submitted.png', fullPage: true });

  // The lot the form made is now on the seller's own list, read back through the same API.
  const list = await api.get('inventory', { headers: { Authorization: `Bearer ${seller.token}` } });
  expect(list.status()).toBe(200);
  const payload = await list.json();
  const items = payload.items || payload.inventory || payload.data || [];
  const created = items.find((i) => i.title === title);
  if (!created) {
    const shown = await page.locator('body').innerText();
    throw new Error(`the form created no lot titled "${title}"; the page said: ${shown.slice(0, 500)}`);
  }

  await page.goto('/inventory');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/seller-inventory.png', fullPage: true });
  expect(await page.locator('body').innerText()).toContain(title);

  // Edit: the price changes on the same lot through the edit page.
  await page.goto(`/inventory/edit/${created.id}`);
  await dismissCookieBanner(page);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/shots/seller-edit-open.png', fullPage: true });
  const price = page.locator('#qty-price');
  if (await price.count() && await price.isVisible()) {
    await price.fill('1350');
  } else {
    const next = page.locator('#form-next-btn');
    if (await next.count()) { await next.click(); await page.waitForTimeout(1500); }
    if (await page.locator('#qty-price').count()) await page.locator('#qty-price').fill('1350');
  }
  const save = page.locator('#form-submit-btn');
  if (await save.count() && await save.isEnabled()) {
    await save.scrollIntoViewIfNeeded();
    await save.click();
  }
  await page.waitForTimeout(4000);
  await page.screenshot({ path: 'test-results/shots/seller-edit-saved.png', fullPage: true });

  const after = await api.get(`inventory/${created.id}`, { headers: { Authorization: `Bearer ${seller.token}` } });
  expect(after.status()).toBe(200);
  const edited = (await after.json()).item || (await after.json());
  expect(Number(edited.unitPrice)).toBe(1350);

  await api.dispose();
});
