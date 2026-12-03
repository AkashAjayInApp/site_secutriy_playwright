/**
 * Used only by CI's "Report & email" job:
 *   npx playwright merge-reports --config merge.config.ts ./all-blob-reports
 * Combines every browser job's blob report into one HTML report, then emails it.
 */
export default {
  testDir: './tests',
  reporter: [
    ['html', { open: 'never' }],
    ['./reporters/email-reporter.ts'],
  ],
};
