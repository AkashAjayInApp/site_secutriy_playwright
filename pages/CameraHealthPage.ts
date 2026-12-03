import { type Locator, type Page, expect } from '@playwright/test';

/** Summary tiles at the top: <div class="stat-item"> label + number. Render fast. */
export const STAT_TILES = ['Clients', 'Sites', 'Poles', 'Cameras'] as const;
/** Coloured alert cards: <div class="dashboard-card"> title + value. Clickable filters. */
export const ALERT_CARDS = ['Critical Alerts', 'Offline', 'Battery (<20%)', 'Poles Down', 'Online'] as const;

export type StatTile = (typeof STAT_TILES)[number];
export type AlertCard = (typeof ALERT_CARDS)[number];

/**
 * QA baseline measured 2026-12-03 (Chromium, cold load of /camera-health):
 *   page shell ready:  ~4s  (flat under 6 concurrent users)
 *   alert cards ready: ~9s with 1 user, ~26s with 6 concurrent users
 * The alert-card API degrades with concurrency, so these timeouts include headroom.
 * If they ever need raising, raise it as a performance bug, not just a test fix.
 */
export const APP_READY_TIMEOUT = 30_000;
export const ALERT_DATA_TIMEOUT = 45_000;

/** /camera-health, the landing page after login. */
export class CameraHealthPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly statusMonitorHeading: Locator;
  readonly downloadReportButton: Locator;
  readonly tableRows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Camera Health Dashboard' });
    this.statusMonitorHeading = page.getByRole('heading', { name: 'Camera Status Monitor' });
    this.downloadReportButton = page.getByRole('button', { name: 'Download Report' });
    this.tableRows = page.locator('table tbody tr');
  }

  async goto() {
    await this.page.goto('/camera-health');
    await expect(this.heading).toBeVisible({ timeout: APP_READY_TIMEOUT });
  }

  statTile(name: StatTile): Locator {
    return this.page.locator('.stat-item').filter({
      has: this.page.locator('.stat-label').getByText(name, { exact: true }),
    });
  }

  alertCard(name: AlertCard): Locator {
    return this.page.locator('.dashboard-card').filter({
      has: this.page.locator('.card-title').getByText(name, { exact: true }),
    });
  }

  /** Waits for the slow alert-card API, then returns the card's number. */
  async alertCount(name: AlertCard): Promise<number> {
    const value = this.alertCard(name).locator('.card-value');
    await expect(value).toHaveText(/^\d[\d,]*$/, { timeout: ALERT_DATA_TIMEOUT });
    return Number((await value.innerText()).replace(/,/g, ''));
  }
}
