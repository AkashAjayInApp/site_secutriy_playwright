import { test, expect } from '../../fixtures/test';
import { type NavTab } from '../../pages/AppShell';
import { AUTH_FILE, hasCredentials } from '../support/auth';

test.skip(!hasCredentials, 'Needs TEST_USER_EMAIL / TEST_USER_PASSWORD');
test.use({ storageState: AUTH_FILE });

// Data-driven: one row per tab → one generated test per tab.
const routes: { tab: NavTab; url: RegExp; landmark: (p: import('@playwright/test').Page) => import('@playwright/test').Locator }[] = [
  { tab: 'USER INSIGHTS', url: /\/user-insights$/, landmark: (p) => p.getByRole('heading', { name: 'User Login & Lifecycle' }) },
  { tab: 'OPS ALERTS', url: /\/ops-alerts$/, landmark: (p) => p.getByRole('heading', { name: 'RIGHT NOW' }) },
  { tab: 'TIMELINE', url: /\/grid$/, landmark: (p) => p.getByText('Save Layout').first() },
  { tab: 'ALARMS', url: /\/event-alerts\//, landmark: (p) => p.getByRole('heading', { name: 'Schedule Alarms' }) },
  { tab: 'GROUPS', url: /\/group$/, landmark: (p) => p.getByText('ADD NEW GROUP') },
  { tab: 'TV WALL', url: /\/tv-wall$/, landmark: (p) => p.getByText('ADD NEW TV WALL') },
];

test.describe('Main navigation', () => {
  test.beforeEach(async ({ cameraHealthPage, isMobile }) => {
    test.skip(isMobile, 'Tabs are behind the hamburger menu on mobile; needs a mobile nav page object');
    await cameraHealthPage.goto();
  });

  for (const { tab, url, landmark } of routes) {
    test(`${tab} tab opens its page @smoke`, async ({ appShell, page }) => {
      await appShell.openTab(tab);
      await expect(page).toHaveURL(url);
      await expect(landmark(page)).toBeVisible({ timeout: 20_000 });
    });
  }

  test('CAMERA HEALTH tab returns to the dashboard', async ({ appShell, cameraHealthPage, page }) => {
    await appShell.openTab('GROUPS');
    await expect(page).toHaveURL(/\/group$/);
    await appShell.openTab('CAMERA HEALTH');
    await expect(page).toHaveURL(/\/camera-health$/);
    await expect(cameraHealthPage.heading).toBeVisible();
  });
});
