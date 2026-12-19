import { defineConfig, devices } from '@playwright/test';

import { userToken } from './tests/data/credentials';
import { evidence } from './tests/evidence';

const PORT = '5174';

export default defineConfig({
  testDir: 'tests/suites/e2e',
  testMatch: '**/*.e2e.test.ts',
  outputDir: 'node_modules/.playwright/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: 0, // flaky if it needs one: repo-testing.no-retries
  reporter: [
    ['list'],
    ...(process.env['CI'] ? [['github'] as const] : []),
    ['html', { open: 'never', outputFolder: 'node_modules/.playwright-report/e2e' }],
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...evidence,
    locale: 'en-US',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm dev',
    env: { PORT, VITE_DEV_TOKEN: userToken() },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
});
