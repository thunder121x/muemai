import { defineConfig, devices } from '@playwright/test'
import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })

const PORT = 3217
const baseURL = `http://localhost:${PORT}`
const isCI = Boolean(process.env.CI)

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 } },
    },
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    // Tests run on the production build. `pnpm test:e2e` builds it first.
    command: `pnpm db:migrate && pnpm db:seed && pnpm start --port ${PORT}`,
    url: baseURL,
    env: { DATABASE_URL: process.env.E2E_DATABASE_URL ?? '', BETTER_AUTH_URL: baseURL },
  },
})
