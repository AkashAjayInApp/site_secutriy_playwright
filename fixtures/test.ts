import { test as base } from '@playwright/test';
import { AppShell } from '../pages/AppShell';
import { CameraHealthPage } from '../pages/CameraHealthPage';
import { LoginPage } from '../pages/LoginPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';

/**
 * Custom fixtures: every test can ask for a page object as a parameter
 * (e.g. `async ({ loginPage }) => ...`) instead of constructing it.
 * Add new page objects here as the suite grows.
 */
type Pages = {
  loginPage: LoginPage;
  resetPasswordPage: ResetPasswordPage;
  appShell: AppShell;
  cameraHealthPage: CameraHealthPage;
};

export const test = base.extend<Pages>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  resetPasswordPage: async ({ page }, use) => use(new ResetPasswordPage(page)),
  appShell: async ({ page }, use) => use(new AppShell(page)),
  cameraHealthPage: async ({ page }, use) => use(new CameraHealthPage(page)),
});

export { expect } from '@playwright/test';
