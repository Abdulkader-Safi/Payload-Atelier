import { defineConfig, devices } from '@playwright/test'

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './dev',
  testMatch: '**/*e2e.spec.{ts,js}',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  // one worker: the dev server shares one SQLite file and one dev user
  workers: 1,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: 'http://localhost:3000',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },
  // E2E_PROD=1 runs against `next build` + `next start` (no on-demand compiling), for the timed
  // preview test (NFR-01). A production server never pushes the schema, so that runs first.
  webServer: {
    command: process.env.E2E_PROD ? 'pnpm dev:push-schema && pnpm dev:build && pnpm dev:start' : 'pnpm dev',
    env: process.env.E2E_PROD ? { NEXT_DIST_DIR: '.next-prod' } : {},
    reuseExistingServer: !process.env.E2E_PROD,
    timeout: process.env.E2E_PROD ? 600_000 : 60_000,
    url: 'http://localhost:3000/admin',
  },
})
