import { type Locator, type Page } from '@playwright/test';

export const NAV_TABS = [
  'CAMERA HEALTH',
  'USER INSIGHTS',
  'OPS ALERTS',
  'TIMELINE',
  'ALARMS',
  'GROUPS',
  'TV WALL',
] as const;
export type NavTab = (typeof NAV_TABS)[number];

/**
 * The header shared by every logged-in page: top navigation and user menu.
 * Page objects for individual screens don't repeat these selectors.
 */
export class AppShell {
  readonly page: Page;
  readonly userName: Locator;
  readonly userRole: Locator;
  readonly userMenuButton: Locator;
  readonly userMenu: Locator;

  constructor(page: Page) {
    this.page = page;
    this.userName = page.locator('.user-wrapper .username');
    this.userRole = page.locator('.user-wrapper .welcome');
    this.userMenuButton = page.locator('.user-wrapper');
    this.userMenu = page.locator('.user-profile-dropdown');
  }

  navTab(name: NavTab): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }

  async openTab(name: NavTab) {
    await this.navTab(name).click();
  }

  async openUserMenu() {
    await this.userName.click();
  }

  async logout() {
    await this.openUserMenu();
    await this.userMenu.getByText('Logout', { exact: true }).click();
  }
}
