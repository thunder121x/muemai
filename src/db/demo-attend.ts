import { config } from 'dotenv'
import { eq, inArray } from 'drizzle-orm'
import { bookingGuests, bookings, user, workshopRounds, workshops } from './schema'

config({ path: '.env.local', quiet: true })

const HOUSE = 'baan-kanom'
const WORKSHOP = 'kanom-krok'
const MINUTE_MS = 60_000
const LOCAL_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1'])

/** Two accounts can then try check-in and reviews without waiting for a real class. */
async function run(emails: readonly string[]) {
  const [teacher, student] = emails.map((email) => email.trim().toLowerCase())
  if (!teacher || !student || teacher === student) {
    throw new Error('Use: pnpm demo:attend <teacher email> <student email>, two accounts.')
  }
  const database = new URL(process.env.DATABASE_URL ?? 'none://none')
  // A host in the query would win over the one in front.
  if (!LOCAL_HOSTS.has(database.hostname) || database.searchParams.has('host')) {
    throw new Error('This makes up a paid booking, so it only works on a local database.')
  }

  // Loaded after the environment is ready, because the client reads it on import.
  const [{ db, closeDb }, { setHouseOwner }] = await Promise.all([
    import('./client'),
    import('../features/teach/owner'),
  ])
  try {
    const accounts = await db
      .select()
      .from(user)
      .where(inArray(user.email, [teacher, student]))
    const visitor = accounts.find(({ email }) => email === student)
    if (accounts.length !== 2 || !visitor) throw new Error('Sign up both accounts first.')
    const [workshop] = await db.select().from(workshops).where(eq(workshops.slug, WORKSHOP))
    if (!workshop) throw new Error('Run pnpm db:seed first.')

    await setHouseOwner(HOUSE, teacher)
    const endsAt = new Date(Date.now() - MINUTE_MS)
    const startsAt = new Date(endsAt.getTime() - 180 * MINUTE_MS)
    await db.transaction(async (tx) => {
      const [round] = await tx
        .insert(workshopRounds)
        .values({ workshopId: workshop.id, startsAt, endsAt, capacity: 8 })
        .returning({ id: workshopRounds.id })
      const [booking] = await tx
        .insert(bookings)
        .values({
          userId: visitor.id,
          roundId: round!.id,
          status: 'confirmed',
          people: 2,
          priceSatang: workshop.priceSatang,
          heldUntil: startsAt,
          paidAt: startsAt,
          noteToTeacher: 'ต้นแพ้กะทิ',
        })
        .returning({ id: bookings.id })
      await tx.insert(bookingGuests).values({ bookingId: booking!.id, position: 2, name: 'ต้น' })
    })
    console.log(
      'Done. Teacher: open /teach, check them in and finish the class. Student: open /hand.',
    )
  } finally {
    await closeDb()
  }
}

run(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Something went wrong')
  process.exitCode = 1
})
