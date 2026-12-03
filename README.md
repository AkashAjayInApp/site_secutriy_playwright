# Site Security System – E2E Tests

End-to-end tests for the Site Security System web app, written with [Playwright](https://playwright.dev) + TypeScript and run on every push by GitHub Actions.

Default target: https://qa.d3evfpbpgx7yu4.amplifyapp.com

## Project layout

```
.
├── .github/workflows/playwright.yml   CI pipeline
├── fixtures/test.ts                   custom `test` that injects page objects
├── pages/                             Page Objects (selectors + actions per page)
│   ├── LoginPage.ts
│   └── ResetPasswordPage.ts
├── tests/auth/                        test specs, grouped by feature
│   ├── login.spec.ts
│   └── reset-password.spec.ts
├── playwright.config.ts               browsers, retries, reporters, baseURL
└── .env.example                       template for local settings
```

**Page Object Model:** tests say *what* the user does (`loginPage.loginAs(...)`), and page classes own *how* (the selectors). When the UI changes, you update one page class instead of every test.

## Run locally

```bash
npm ci
npx playwright install          # one-time browser download
cp .env.example .env            # optional: add a test account

npm test                        # all browsers
npm run test:chromium           # one browser
npm run test:smoke              # only tests tagged @smoke
npm run test:headed             # watch it in a real browser
npm run test:ui                 # interactive UI mode, great for debugging
npm run report                  # open the last HTML report
npm run codegen                 # record clicks → generated test code
```

## Configuration

| Variable | Where | Purpose |
|---|---|---|
| `BASE_URL` | `.env` / repo **Variable** | Environment under test (defaults to QA) |
| `TEST_USER_EMAIL` | `.env` / repo **Secret** | Dedicated test account (optional) |
| `TEST_USER_PASSWORD` | `.env` / repo **Secret** | Its password (optional) |

Tests that need a real account are **skipped** when the credentials are not set.

## CI pipeline (GitHub Actions)

Triggers: push to `main`, pull requests into `main`, nightly at 02:30 UTC, and manually via **Actions → E2E Tests → Run workflow** (where you choose the browser and full or smoke suite).

```
typecheck ──► e2e (chromium | firefox | webkit | mobile-chrome)   ← run in parallel
```

- Retries failed tests 2× in CI. A test that passes only on retry is reported as **flaky**.
- Each browser uploads an HTML report and its traces, videos, and JUnit XML as build artifacts (kept for 14 days).
- To debug a CI failure: download `test-results-<browser>`, then run `npx playwright show-trace path/to/trace.zip`.

## Adding tests

1. Add or extend a page object in `pages/` and register it in `fixtures/test.ts`.
2. Write the spec in `tests/<feature>/` and import `test`/`expect` from `fixtures/test`.
3. Tag critical-path tests with `@smoke` in the title.
4. Prefer `getByRole` / `getByText` / ids over CSS classes, and rely on `expect(...)` auto-waiting, never `waitForTimeout`.
