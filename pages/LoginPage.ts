import { type Locator, type Page, expect } from '@playwright/test';

/**
 * Page Object for /login.
 * Tests describe *what* the user does (loginAs, expectError); this class owns
 * *how* (selectors). When the UI changes, you fix one file, not every test.
 */
export class LoginPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly showPasswordToggle: Locator;
  readonly rememberMe: Locator;
  readonly rememberMeLabel: Locator;
  readonly forgotPasswordLink: Locator;
  readonly loginButton: Locator;
  readonly version: Locator;
  readonly errorToast: Locator;
  readonly emailValidationError: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Watch Now!' });
    this.emailInput = page.locator('#userName');
    this.passwordInput = page.locator('#password');
    // The eye icon has no accessible name; it is the only type="button" inside the login form.
    this.showPasswordToggle = page.locator('form button[type="button"]');
    // PrimeReact styles the checkbox: the real <input> sits under a custom box, so
    // Playwright's check() can't click it. Users click the label, so the tests do too.
    this.rememberMe = page.getByRole('checkbox', { name: 'Remember Me' });
    this.rememberMeLabel = page.getByText('Remember Me', { exact: true });
    this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot Password?' });
    this.loginButton = page.getByRole('button', { name: 'LOGIN' });
    this.version = page.getByText(/^Version: \d+\.\d+\.\d+$/);
    this.errorToast = page.locator('.p-toast-message-error');
    // Inline message under the email field when the address is malformed.
    this.emailValidationError = page.getByText('Please enter a valid email', { exact: true });
  }

  async goto() {
    await this.page.goto('/login');
    await expect(this.heading).toBeVisible();
  }

  async fill(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
  }

  async loginAs(email: string, password: string) {
    await this.fill(email, password);
    await this.loginButton.click();
  }

  async expectError(message: string | RegExp) {
    await expect(this.errorToast).toContainText(message);
  }
}
