import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';

/**
 * One config, every environment.
 * BASE_URL picks the environment (qa by default), so the same tests can run
 * against qa / staging / prod just by changing an env var — locally via .env,
 * in CI via a GitHub Actions variable.
 */
const BASE_URL = process.env.BASE_URL ?? 'https://qa.d3evfpbpgx7yu4.amplifyapp.com';
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,              // a stray test.only must never silently shrink the CI suite
  retries: isCI ? 2 : 0,         // retry in CI only, so flakiness is visible locally
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 10_000 },   // the app talks to Cognito; give network-backed UI time to settle

  reporter: isCI
    ? [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }], ['github']]
    : [['list'], ['html', { open: 'on-failure' }]],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',     // full timeline (DOM, network, console) for any test that needed a retry
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
  ],
});
