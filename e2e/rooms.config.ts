// Playwright config for the multiplayer e2e only. Needs local Supabase running and .env.local.
// Its own port, so it never reuses a dev server started without the shortened idle window.
//   npm run e2e:rooms   (npm run e2e:all runs solo, cards and rooms)
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.ROOMS_E2E_PORT ?? 3110);

export default defineConfig({
  testDir: '.',
  testMatch: 'rooms.spec.ts',
  timeout: 300_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices['Pixel 7'],
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx next dev -p ${PORT}`,
    cwd: path.join(__dirname, '..'),
    url: `http://localhost:${PORT}/room/join`,
    reuseExistingServer: true,
    timeout: 180_000,
    env: { NEXT_PUBLIC_IDLE_SKIP_MS: '3000', NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}` },
  },
});
