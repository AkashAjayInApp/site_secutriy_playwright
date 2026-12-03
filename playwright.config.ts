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
  // Capped on purpose: every worker is a real user session on the shared QA backend,
  // and its dashboard API slows sharply with concurrency (see CameraHealthPage.ts).
  workers: isCI ? 2 : 3,
  timeout: 30_000,
  expect: { timeout: 10_000 },   // the app talks to Cognito; give network-backed UI time to settle

  // CI: each browser job also writes a blob report; the workflow's final job merges them
  // into one HTML report and sends ONE results email (see merge.config.ts).
  // Locally: the email reporter (listed after html, so the report exists to attach)
  // sends results when SMTP_HOST and EMAIL_TO are set in .env.
  reporter: isCI
    ? [
        ['list'],
        ['html', { open: 'never' }],
        ['junit', { outputFile: 'test-results/junit.xml' }],
        ['github'],
        ['blob', { fileName: `report-${process.env.BLOB_REPORT_NAME ?? 'run'}.zip` }],
      ]
    : [['list'], ['html', { open: 'on-failure' }], ['./reporters/email-reporter.ts']],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',     // full timeline (DOM, network, console) for any test that needed a retry
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    // Logs in once and saves the session; every browser project waits for it.
    { name: 'setup', testMatch: /auth\.setup\.ts/ },

    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, dependencies: ['setup'] },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, dependencies: ['setup'] },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, dependencies: ['setup'] },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] }, dependencies: ['setup'] },
  ],
});
