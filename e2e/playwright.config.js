import { defineConfig, devices } from '@playwright/test';

/**
 * Browser verification for the Dead2Deal platform.
 *
 * The suite runs against the web app built for this run and served locally, with its own API and
 * its own Postgres (see .github/workflows/e2e.yml). Nothing here points at the live site: the live
 * checks are read-only and live in a separate spec.
 *
 * Every test keeps a screenshot, pass or fail, so the report can point at one image per flow.
 */
const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests',
  globalSetup: './global-setup.js',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'results.json' }], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    screenshot: 'on',
    trace: 'retain-on-failure',
    video: 'off',
    actionTimeout: 20_000,
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: /mobile\.spec\.js/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile',
      testMatch: /mobile\.spec\.js/,
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
    },
  ],
});
