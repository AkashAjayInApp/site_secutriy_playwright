import { type Locator, type Page, expect } from '@playwright/test';

export class ResetPasswordPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly sendOtpButton: Locator;
  readonly backToLoginButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Get OTP' });
    this.emailInput = page.locator('#emailInput');
    this.sendOtpButton = page.getByRole('button', { name: 'Send OTP' });
    this.backToLoginButton = page.getByRole('button', { name: 'Go to Login Page' });
  }

  async goto() {
    await this.page.goto('/reset-password');
    await expect(this.heading).toBeVisible();
  }
}
