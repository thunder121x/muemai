import { config } from 'dotenv'
import { defineConfig } from 'vitest/config'

config({ path: '.env.local', quiet: true })

const testEnv = {
  DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
  BETTER_AUTH_SECRET: 'test-only-secret-that-is-long-enough',
  BETTER_AUTH_URL: 'http://localhost:3000',
}

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    coverage: {
      include: ['src/features/**', 'src/lib/**'],
      exclude: ['**/*.test.*'],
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
          globalSetup: ['tests/integration/global-setup.ts'],
          // All files share one database.
          fileParallelism: false,
        },
      },
    ],
  },
})
