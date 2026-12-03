import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { AUTH_FILE, hasCredentials } from './support/auth';

/**
 * Runs once before the browser projects (see `dependencies` in playwright.config.ts).
 * Logs in through the real UI and saves the browser session (Cognito tokens in
 * localStorage) to AUTH_FILE. Logged-in tests start from that file, so they skip
 * the login form, which is faster and puts less load on Cognito.
 */
setup('authenticate', async ({ page }) => {
  setup.skip(!hasCredentials, 'TEST_USER_EMAIL / TEST_USER_PASSWORD not set');

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.loginAs(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
  await expect(page).toHaveURL(/\/camera-health$/, { timeout: 30_000 });

  await page.context().storageState({ path: AUTH_FILE });
});
