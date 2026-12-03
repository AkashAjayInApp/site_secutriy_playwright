import { test, expect } from '../../fixtures/test';
import { hasCredentials } from '../support/auth';

/**
 * Deliberately does NOT reuse the saved session. Logging out can revoke
 * Cognito tokens, which would break the shared session for every other test
 * running in parallel. So this test logs in on its own and only kills its own session.
 */
test.describe('Logout', () => {
  test.skip(!hasCredentials, 'Needs TEST_USER_EMAIL / TEST_USER_PASSWORD');

  test('logout returns to login and protects the app again @smoke', async ({ loginPage, appShell, page, isMobile }) => {
    test.skip(isMobile, 'User menu trigger is hidden in the mobile header');

    await loginPage.goto();
    await loginPage.loginAs(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await expect(page).toHaveURL(/\/camera-health$/, { timeout: 30_000 });

    await appShell.logout();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/camera-health');
    await expect(page).toHaveURL(/\/login$/);
  });
});
