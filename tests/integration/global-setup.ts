import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'

/** These tests delete data, so refuse to run on anything but a test database. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must point to a database whose name ends in "_test".')
  }

  const db = drizzle(url)
  await migrate(db, { migrationsFolder: './drizzle' })
  await db.$client.end()
}
