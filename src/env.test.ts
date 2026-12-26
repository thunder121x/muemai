import { beforeEach, expect, test, vi } from 'vitest'

const VALID = {
  DATABASE_URL: 'postgres://localhost/muemai',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
  BETTER_AUTH_URL: 'http://localhost:3000',
  STRIPE_SECRET_KEY: '',
  STRIPE_WEBHOOK_SECRET: '',
  STRIPE_API_URL: '',
}
const KEYS = { STRIPE_SECRET_KEY: 'sk_test_1', STRIPE_WEBHOOK_SECRET: 'whsec_1' }

const readEnv = async (change: Partial<typeof VALID> = {}) => {
  for (const [name, value] of Object.entries({ ...VALID, ...change })) vi.stubEnv(name, value)
  return (await import('./env')).env
}

beforeEach(() => vi.resetModules())

test('works without Stripe', async () => {
  expect((await readEnv()).STRIPE_SECRET_KEY).toBeUndefined()
})

test('accepts test keys', async () => {
  expect(await readEnv(KEYS)).toMatchObject(KEYS)
})

test.each([
  ['a live key', { ...KEYS, STRIPE_SECRET_KEY: 'sk_live_secret' }],
  ['half of the keys', { STRIPE_SECRET_KEY: 'sk_test_1' }],
  ['another server in place of Stripe', { ...KEYS, STRIPE_API_URL: 'http://evil.example' }],
])('refuses %s, without repeating the value', async (_, change) => {
  await expect(readEnv(change)).rejects.toThrow(/STRIPE_/)
  await expect(readEnv(change)).rejects.not.toThrow(/live_secret|evil/)
})
