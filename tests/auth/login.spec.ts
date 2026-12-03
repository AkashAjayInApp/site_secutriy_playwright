import { test, expect } from '../../fixtures/test';

// A made-up account: never use a real user for negative tests, or repeated
// CI runs could lock that user out.
const UNKNOWN_USER = { email: 'qa.automation.nonexistent@example.com', password: 'WrongPass123!' };

test.describe('Login page', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('root URL redirects to login @smoke', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page).toHaveTitle('Site Security System');
  });

  test('renders all login controls @smoke', async ({ loginPage }) => {
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
    await expect(loginPage.rememberMe).not.toBeChecked();
    await expect(loginPage.forgotPasswordLink).toBeVisible();
    await expect(loginPage.version).toBeVisible();
  });

  test('LOGIN is disabled until email and password are entered', async ({ loginPage }) => {
    await expect(loginPage.loginButton).toBeDisabled();
    await loginPage.emailInput.fill('someone@example.com');
    await expect(loginPage.loginButton).toBeDisabled();
    await loginPage.passwordInput.fill('anything');
    await expect(loginPage.loginButton).toBeEnabled();
  });

  test('shows a validation message for a malformed email', async ({ loginPage, page }) => {
    await loginPage.fill('notanemail', 'anything');
    await loginPage.emailInput.blur();
    await expect(page.getByText('Please enter a valid email')).toBeVisible();
  });

  test('eye icon toggles password visibility', async ({ loginPage }) => {
    await loginPage.passwordInput.fill('Secret123!');
    await loginPage.showPasswordToggle.click();
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'text');
    await loginPage.showPasswordToggle.click();
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
  });

  test('Remember Me can be toggled', async ({ loginPage }) => {
    await loginPage.rememberMeLabel.click();
    await expect(loginPage.rememberMe).toBeChecked();
    await loginPage.rememberMeLabel.click();
    await expect(loginPage.rememberMe).not.toBeChecked();
  });

  test('wrong credentials show an error and stay on login @smoke', async ({ loginPage, page }) => {
    await loginPage.loginAs(UNKNOWN_USER.email, UNKNOWN_USER.password);
    await loginPage.expectError('Incorrect email or password!');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('Forgot Password link opens the reset page', async ({ loginPage, resetPasswordPage, page }) => {
    await loginPage.forgotPasswordLink.click();
    await expect(page).toHaveURL(/\/reset-password$/);
    await expect(resetPasswordPage.heading).toBeVisible();
  });

  test('protected routes redirect anonymous users to login @smoke', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe('Login with a real account', () => {
  // Credentials come from env vars (.env locally, GitHub Secrets in CI), never from code.
  const email = process.env.TEST_USER_EMAIL;
  const password = process.env.TEST_USER_PASSWORD;
  test.skip(!email || !password, 'Set TEST_USER_EMAIL and TEST_USER_PASSWORD to run');

  test('valid credentials land on the Camera Health dashboard @smoke', async ({ loginPage, cameraHealthPage, page }) => {
    await loginPage.goto();
    await loginPage.loginAs(email!, password!);
    await expect(page).toHaveURL(/\/camera-health$/, { timeout: 30_000 });
    await expect(cameraHealthPage.heading).toBeVisible();
  });
});
