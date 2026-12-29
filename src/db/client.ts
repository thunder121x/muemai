import { attachDatabasePool } from '@vercel/functions'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { env } from '@/env'
import * as schema from './schema'

const globalForDb = globalThis as typeof globalThis & { dbPool?: Pool }

function createPool() {
  const pool = new Pool({ connectionString: env.DATABASE_URL })
  // Without a listener, a dropped idle connection would crash the process.
  pool.on('error', (error) => console.error('Idle database connection failed', error))
  // On Vercel, closes connections that are not used before the server goes to sleep.
  if (process.env.VERCEL) attachDatabasePool(pool)
  return pool
}

const pool = globalForDb.dbPool ?? createPool()

// Hot reload re-runs this module, so reuse one pool in development.
if (process.env.NODE_ENV !== 'production') globalForDb.dbPool = pool

export const db = drizzle(pool, { schema })
export const closeDb = () => pool.end()
