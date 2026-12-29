import { config } from 'dotenv'
import { sql } from 'drizzle-orm'
import { CAPACITY, DEMO_HOUSES, DEMO_WORKSHOPS, getDemoRounds } from './demo-data'
import { houses, workshopRounds, workshops } from './schema'

config({ path: '.env.local', quiet: true })

async function seed() {
  // Loaded after the environment is ready, because the client reads it on import.
  const { db, closeDb } = await import('./client')

  try {
    if (process.argv.includes('--if-empty') && (await db.$count(houses)) > 0) {
      console.log('There are houses already, so nothing was added.')
      return
    }
    await db.transaction(async (tx) => {
      const savedHouses = await tx
        .insert(houses)
        .values([...DEMO_HOUSES])
        .onConflictDoUpdate({
          target: houses.slug,
          set: {
            latitude: sql`excluded.latitude`,
            longitude: sql`excluded.longitude`,
            storyTh: sql`excluded.story_th`,
            storyEn: sql`excluded.story_en`,
            teachesInEnglish: sql`excluded.teaches_in_english`,
          },
        })
        .returning({ id: houses.id, slug: houses.slug })
      const houseIds = new Map(savedHouses.map(({ id, slug }) => [slug, id]))

      for (const { houseSlug, firstRound, ...workshop } of DEMO_WORKSHOPS) {
        const houseId = houseIds.get(houseSlug)
        if (!houseId) throw new Error(`Unknown house: ${houseSlug}`)

        const values = {
          ...workshop,
          houseId,
          durationMinutes: firstRound.durationHours * 60,
          groupSize: CAPACITY,
          includedTh: [...workshop.includedTh],
          includedEn: [...workshop.includedEn],
        }
        const [saved] = await tx
          .insert(workshops)
          .values(values)
          .onConflictDoUpdate({ target: workshops.slug, set: values })
          .returning({ id: workshops.id })
        if (!saved) throw new Error(`Could not save workshop: ${workshop.slug}`)

        const rounds = getDemoRounds(firstRound, new Date())
        await tx
          .insert(workshopRounds)
          .values(rounds.map((round) => ({ ...round, workshopId: saved.id })))
          .onConflictDoNothing()
      }
    })
    console.log(`Seeded ${DEMO_WORKSHOPS.length} workshops.`)
  } finally {
    await closeDb()
  }
}

seed().catch((error) => {
  console.error('Seeding failed', error)
  process.exitCode = 1
})
