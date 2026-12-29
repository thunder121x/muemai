import { config } from 'dotenv'
import { sql } from 'drizzle-orm'
import { DEMO_HOUSES, DEMO_WORKSHOPS, getDemoRounds, toWorkshopRow } from './demo-data'
import { houses, workshopRounds, workshops } from './schema'

config({ path: '.env.local', quiet: true })

async function seed() {
  // Loaded after the environment is ready, because the client reads it on import.
  const { db, closeDb } = await import('./client')

  try {
    // For the real site: what people changed there stays as it is.
    if (process.argv.includes('--add-missing')) {
      const { addMissingDemo } = await import('./demo-missing')
      console.log(`Added ${await addMissingDemo()} sample workshops.`)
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

      for (const workshop of DEMO_WORKSHOPS) {
        const values = toWorkshopRow(workshop, houseIds)
        const [saved] = await tx
          .insert(workshops)
          .values(values)
          .onConflictDoUpdate({ target: workshops.slug, set: values })
          .returning({ id: workshops.id })
        if (!saved) throw new Error(`Could not save workshop: ${workshop.slug}`)

        const rounds = getDemoRounds(workshop.firstRound, new Date())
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
