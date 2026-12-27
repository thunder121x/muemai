import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier'

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  prettier,
  { rules: { 'no-console': ['error', { allow: ['warn', 'error'] }] } },
  // Scripts that report to the person who runs them.
  {
    files: [
      'src/db/{seed,demo-attend}.ts',
      'src/features/teach/set-owner.ts',
      'src/features/admin/set-admin.ts',
    ],
    rules: { 'no-console': 'off' },
  },
  globalIgnores([
    'ref/**',
    '.next/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'next-env.d.ts',
  ]),
])
