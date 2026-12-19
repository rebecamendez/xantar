import { defineConfig, devices } from '@playwright/test';

import { evidence } from './tests/evidence';

const PORT = '4173';

// The API and Postgres must already be up (pnpm dev:setup and a running API): see docs of the test levels.
// The web is the production build, served by `vite preview`, which also proxies /api to the API.
// The build gets a real token from the API's own script, through VITE_SYSTEM_TEST_TOKEN on this command line only.
export default defineConfig({
  testDir: 'tests/suites/system',
  testMatch: '**/*.system.test.ts',
  outputDir: 'node_modules/.playwright/system',
  fullyParallel: false,
  retries: process.env['CI'] ? 1 : 0, // real services: repo-testing.system-retry
  reporter: [
    ['list'],
    ...(process.env['CI'] ? [['github'] as const] : []),
    ['html', { open: 'never', outputFolder: 'node_modules/.playwright-report/system' }],
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...evidence,
    locale: 'en-US',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command:
      'VITE_SYSTEM_TEST_TOKEN=$(pnpm --silent --filter @xantar/api dev:token | tail -n 1) pnpm build && pnpm preview',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
