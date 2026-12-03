import { test, expect } from '../../fixtures/test';
import { ALERT_CARDS, APP_READY_TIMEOUT, STAT_TILES } from '../../pages/CameraHealthPage';
import { AUTH_FILE, hasCredentials } from '../support/auth';

test.skip(!hasCredentials, 'Needs TEST_USER_EMAIL / TEST_USER_PASSWORD');
test.use({ storageState: AUTH_FILE });

test.describe('Camera Health dashboard', () => {
  test.beforeEach(async ({ cameraHealthPage }) => {
    await cameraHealthPage.goto();
  });

  test('shows the logged-in user and role @smoke', async ({ appShell, isMobile }) => {
    test.skip(isMobile, 'User name/role are hidden in the mobile header');
    await expect(appShell.userName).toHaveText('Malavika');
    await expect(appShell.userRole).toHaveText('Super Admin');
  });

  test('summary tiles show counts @smoke', async ({ cameraHealthPage }) => {
    for (const name of STAT_TILES) {
      await expect(cameraHealthPage.statTile(name).locator('.stat-number'), `tile "${name}"`).toHaveText(/^\d[\d,]*$/, {
        timeout: APP_READY_TIMEOUT,
      });
    }
  });

  test('alert cards load their counts @smoke', async ({ cameraHealthPage }) => {
    test.setTimeout(90_000); // the alert-card API is slow; see ALERT_DATA_TIMEOUT
    for (const name of ALERT_CARDS) {
      const count = await cameraHealthPage.alertCount(name);
      expect(count, `alert card "${name}"`).toBeGreaterThanOrEqual(0);
    }
  });

  test('camera status table loads rows', async ({ cameraHealthPage }) => {
    await expect(cameraHealthPage.statusMonitorHeading).toBeVisible();
    await expect(cameraHealthPage.downloadReportButton).toBeVisible();
    await expect(cameraHealthPage.tableRows.first()).toBeVisible({ timeout: APP_READY_TIMEOUT });
  });

  test('clicking the Offline card shows only offline cameras', async ({ cameraHealthPage }) => {
    test.setTimeout(90_000);
    const offline = await cameraHealthPage.alertCount('Offline');
    test.skip(offline === 0, 'No offline cameras in QA right now; nothing to filter');

    await cameraHealthPage.alertCard('Offline').click();

    // Every visible row says offline, and there's at least one row.
    // The DOM text is lowercase "offline" (CSS capitalises it), hence ignoreCase.
    // The filtered table can take >10s on QA (rows show loading placeholders until then),
    // so the first check gets the same long wait as the rest of the dashboard.
    await expect(cameraHealthPage.tableRows.first()).toContainText('offline', {
      ignoreCase: true,
      timeout: APP_READY_TIMEOUT,
    });
    await expect(cameraHealthPage.tableRows.filter({ hasNotText: /offline/i })).toHaveCount(0);
  });

  test('user menu offers password, settings and logout', async ({ appShell, isMobile }) => {
    test.skip(isMobile, 'User menu trigger is hidden in the mobile header');
    await appShell.openUserMenu();
    for (const item of ['Update Password', 'Settings', 'Logout']) {
      await expect(appShell.userMenu.getByText(item, { exact: true })).toBeVisible();
    }
  });
});
