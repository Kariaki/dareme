import { defineConfig, devices } from '@playwright/test';

// Not 3000: other worktrees run their dev servers there, and reuseExistingServer would test the wrong app.
const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'mobile-chromium', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: `npx next dev -p ${port}`, url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
