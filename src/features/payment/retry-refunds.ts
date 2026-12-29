import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })

// Loaded after the settings above, which they read right away.
const { closeDb } = await import('@/db/client')
const { retryRefunds } = await import('./unfinished')
const { settleAllTopUps } = await import('@/features/wallet/settle-top-up')

try {
  const { done, failed } = await retryRefunds()
  console.warn(`Refunds sent: ${done}. Still owed: ${failed}.`)
  const topUps = await settleAllTopUps()
  console.warn(`Wallet top-ups that could not be checked: ${topUps.failed}.`)
  if (failed + topUps.failed > 0) process.exitCode = 1
} finally {
  await closeDb()
}
