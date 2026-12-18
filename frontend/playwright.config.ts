import { defineConfig, devices } from '@playwright/test'

import { COGNITO } from './e2e/support/cognito'

const PORT = 4173
const OUT_DIR = 'dist-e2e'

/**
 * End-to-end tests of the main journeys, in a real browser, against the
 * production build. The API and Cognito are mocked at the network level
 * (e2e/support), so nothing leaves the machine.
 *
 * `--mode e2e` keeps Vite away from the real settings in .env.production.
 * PLAYWRIGHT_CHANNEL=chrome uses the installed Chrome instead of
 * Playwright's own Chromium (`npx playwright install chromium`).
 */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    locale: 'en-GB',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npx vite build --mode e2e --outDir ${OUT_DIR} && npx vite preview --outDir ${OUT_DIR} --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    env: {
      VITE_COGNITO_AUTHORITY: COGNITO.authority,
      VITE_COGNITO_CLIENT_ID: COGNITO.clientId,
      VITE_COGNITO_DOMAIN: COGNITO.domain,
    },
  },
})
