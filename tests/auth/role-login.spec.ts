import { test, expect } from '../../fixtures/test';

/**
 * Login test cases from the manual test sheet, run once per role:
 *   Super admin:  SA_01–SA_05
 *   Client admin: CA_65–CA_68
 * Each title starts with the sheet ID so results map straight back to it.
 *
 * "Invalid email" covers two different cases, and the app handles them differently:
 *   - malformed (not an email at all): inline "Please enter a valid email", no request sent
 *   - well-formed but unregistered:   Cognito rejects it with the "Incorrect email or password!" toast
 */

const MALFORMED_EMAIL = 'notanemail';
// Made-up account: negative tests must never target a real user, or repeated runs could lock it out.
const UNREGISTERED_EMAIL = 'qa.automation.nonexistent@example.com';
const WRONG_PASSWORD = 'WrongPass123!';

type Role = {
  name: string;
  /** Text in the header's role badge after login. */
  roleLabel: string;
  /** Where this role lands after logging in. */
  landingUrl: RegExp;
  email?: string;
  password?: string;
  envVars: string;
  /** Sheet IDs for: valid login, invalid email, invalid password, both invalid. */
  ids: [string, string, string, string];
};

const ROLES: Role[] = [
  {
    name: 'Super admin',
    roleLabel: 'Super Admin',
    landingUrl: /\/camera-health$/,
    email: process.env.TEST_USER_EMAIL,
    password: process.env.TEST_USER_PASSWORD,
    envVars: 'TEST_USER_EMAIL / TEST_USER_PASSWORD',
    ids: ['SA_01', 'SA_02', 'SA_03', 'SA_04'],
  },
  {
    name: 'Client admin',
    roleLabel: 'Client Admin',
    landingUrl: /\/grid$/,
    email: process.env.CLIENT_ADMIN_EMAIL,
    password: process.env.CLIENT_ADMIN_PASSWORD,
    envVars: 'CLIENT_ADMIN_EMAIL / CLIENT_ADMIN_PASSWORD',
    ids: ['CA_65', 'CA_66', 'CA_67', 'CA_68'],
  },
];

for (const role of ROLES) {
  const [validId, badEmailId, badPasswordId, bothBadId] = role.ids;
  const who = role.name.toLowerCase();

  test.describe(`${role.name} login`, () => {
    test.skip(!role.email || !role.password, `Needs ${role.envVars}`);

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.goto();
    });

    test(`${validId} ${who} can log in with valid credentials @smoke`, async ({ loginPage, appShell, page, isMobile }) => {
      await loginPage.loginAs(role.email!, role.password!);

      await expect(page).toHaveURL(role.landingUrl, { timeout: 30_000 });
      if (!isMobile) {
        // The role badge is hidden in the mobile header.
        await expect(appShell.userRole).toHaveText(role.roleLabel);
      }
    });

    test(`${badEmailId} invalid email with a valid password is rejected`, async ({ loginPage, page }) => {
      await test.step('malformed email shows the email validation message', async () => {
        await loginPage.loginAs(MALFORMED_EMAIL, role.password!);
        await expect(loginPage.emailValidationError).toBeVisible();
        await expect(page).toHaveURL(/\/login$/);
      });

      await test.step('unregistered email shows the credentials error', async () => {
        await loginPage.goto();
        await loginPage.loginAs(UNREGISTERED_EMAIL, role.password!);
        await loginPage.expectError('Incorrect email or password!');
        await expect(page).toHaveURL(/\/login$/);
      });
    });

    test(`${badPasswordId} valid email with an invalid password is rejected`, async ({ loginPage, page }, testInfo) => {
      // A real failed login against this account. Run it in one browser only, so a
      // full run doesn't stack up failed attempts and get the account throttled by
      // Cognito (which would break every test that logs in with it).
      test.skip(testInfo.project.name !== 'chromium', 'Runs in chromium only to protect the real account');

      await loginPage.loginAs(role.email!, WRONG_PASSWORD);
      await loginPage.expectError('Incorrect email or password!');
      await expect(page).toHaveURL(/\/login$/);
      await expect(loginPage.passwordInput).toBeVisible();
    });

    test(`${bothBadId} invalid email with an invalid password is rejected`, async ({ loginPage, page }) => {
      await test.step('malformed email shows the email validation message', async () => {
        await loginPage.loginAs(MALFORMED_EMAIL, WRONG_PASSWORD);
        await expect(loginPage.emailValidationError).toBeVisible();
        await expect(page).toHaveURL(/\/login$/);
      });

      await test.step('unregistered email shows the credentials error', async () => {
        await loginPage.goto();
        await loginPage.loginAs(UNREGISTERED_EMAIL, WRONG_PASSWORD);
        await loginPage.expectError('Incorrect email or password!');
        await expect(page).toHaveURL(/\/login$/);
      });
    });
  });
}

test.describe('Super admin password reset', () => {
  test.skip(!process.env.TEST_USER_EMAIL, 'Needs TEST_USER_EMAIL');

  test('SA_05 Forgot Password link opens the Get OTP page @smoke', async ({ loginPage, resetPasswordPage, page }) => {
    const email = process.env.TEST_USER_EMAIL!;
    await loginPage.goto();
    await loginPage.forgotPasswordLink.click();

    await expect(page).toHaveURL(/\/reset-password$/);
    await expect(resetPasswordPage.heading).toBeVisible();
    // The user can enter their email to request the code (sending it is SA_06).
    await resetPasswordPage.emailInput.fill(email);
    await expect(resetPasswordPage.emailInput).toHaveValue(email);
    await expect(resetPasswordPage.sendOtpButton).toBeEnabled();
  });
});
