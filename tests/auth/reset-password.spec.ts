import { test, expect } from '../../fixtures/test';

test.describe('Reset password page', () => {
  test.beforeEach(async ({ resetPasswordPage }) => {
    await resetPasswordPage.goto();
  });

  test('renders the OTP request form @smoke', async ({ resetPasswordPage }) => {
    await expect(resetPasswordPage.emailInput).toBeVisible();
    await expect(resetPasswordPage.sendOtpButton).toBeVisible();
    await expect(resetPasswordPage.backToLoginButton).toBeVisible();
  });

  test('rejects a malformed email', async ({ resetPasswordPage, page }) => {
    await resetPasswordPage.emailInput.fill('bad');
    await resetPasswordPage.sendOtpButton.click();
    await expect(page.getByText('Enter valid Email')).toBeVisible();
  });

  test('"Go to Login Page" returns to login', async ({ resetPasswordPage, page }) => {
    await resetPasswordPage.backToLoginButton.click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
