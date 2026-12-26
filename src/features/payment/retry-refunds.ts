import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })

// Loaded after the settings above, which they read right away.
const { closeDb } = await import('@/db/client')
const { retryRefunds } = await import('./unfinished')

try {
  const { done, failed } = await retryRefunds()
  console.warn(`Refunds sent: ${done}. Still owed: ${failed}.`)
  if (failed > 0) process.exitCode = 1
} finally {
  await closeDb()
}
