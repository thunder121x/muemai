import { defineConfig, devices } from '@playwright/test'
import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })

const PORT = 3217
const baseURL = `http://localhost:${PORT}`
const STRIPE_PORT = 3218
const stripeURL = `http://127.0.0.1:${STRIPE_PORT}`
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
  webServer: [
    {
      command: 'pnpm tsx tests/fake-stripe/start.ts',
      url: `${stripeURL}/health`,
      env: { PORT: String(STRIPE_PORT) },
    },
    {
      // Tests run on the production build. `pnpm test:e2e` builds it first.
      command: `pnpm db:migrate && pnpm db:seed && pnpm start --port ${PORT}`,
      url: baseURL,
      env: {
        DATABASE_URL: process.env.E2E_DATABASE_URL ?? '',
        BETTER_AUTH_URL: baseURL,
        // These replace any real test keys, so tests never reach Stripe.
        STRIPE_SECRET_KEY: 'sk_test_fake',
        STRIPE_WEBHOOK_SECRET: 'whsec_fake',
        STRIPE_API_URL: stripeURL,
        S3_ENDPOINT: 'http://127.0.0.1:8333',
        S3_BUCKET: 'muemai-test',
        S3_ACCESS_KEY_ID: 'muemai',
        S3_SECRET_ACCESS_KEY: 'muemai-local-only',
      },
    },
  ],
})
