import { Client } from 'pg'

/** Seats held by an earlier run would make classes look full, so each run starts without bookings. */
export default async function setup() {
  const url = process.env.E2E_DATABASE_URL
  if (!url || !new URL(url).pathname.endsWith('_e2e')) {
    throw new Error('E2E_DATABASE_URL must point to a database whose name ends in "_e2e".')
  }

  const database = new Client({ connectionString: url })
  await database.connect()
  await database.query('delete from wallet_entries')
  await database.query('delete from wallet_top_ups')
  await database.query('delete from bookings')
  await database.end()
}
