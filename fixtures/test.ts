import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';

/**
 * Custom fixtures: every test can ask for `loginPage` / `resetPasswordPage`
 * as a parameter instead of constructing page objects itself.
 * Add new page objects here as the suite grows.
 */
type Pages = {
  loginPage: LoginPage;
  resetPasswordPage: ResetPasswordPage;
};

export const test = base.extend<Pages>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  resetPasswordPage: async ({ page }, use) => use(new ResetPasswordPage(page)),
});

export { expect } from '@playwright/test';
