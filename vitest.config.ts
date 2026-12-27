import { config } from 'dotenv'
import { defineConfig } from 'vitest/config'

config({ path: '.env.local', quiet: true })

const testEnv = {
  DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
  BETTER_AUTH_SECRET: 'test-only-secret-that-is-long-enough',
  BETTER_AUTH_URL: 'http://localhost:3000',
  STRIPE_SECRET_KEY: 'sk_test_fake',
  STRIPE_WEBHOOK_SECRET: 'whsec_fake',
  // The tests start a stand-in for Stripe here.
  STRIPE_API_URL: 'http://127.0.0.1:3219',
  // The container from docker-compose.yml, with a bucket only for tests.
  S3_ENDPOINT: 'http://127.0.0.1:8333',
  S3_BUCKET: 'muemai-test',
  S3_ACCESS_KEY_ID: 'muemai',
  S3_SECRET_ACCESS_KEY: 'muemai-local-only',
}

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    coverage: {
      include: ['src/features/**', 'src/lib/**'],
      exclude: [
        '**/*.test.*',
        'src/features/payment/retry-refunds.ts',
        'src/features/teach/set-owner.ts',
        'src/features/admin/set-admin.ts',
      ],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.{ts,tsx}'],
          setupFiles: ['tests/setup-dom.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.test.ts'],
          env: testEnv,
          // next-intl imports Next.js in a way that only works when Vite resolves it.
          server: { deps: { inline: ['next-intl'] } },
          globalSetup: ['tests/integration/global-setup.ts'],
          // All files share one database.
          fileParallelism: false,
        },
      },
    ],
  },
})
