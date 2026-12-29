import { isNull } from 'drizzle-orm'
import { db } from './client'
import { DEMO_HOUSES, DEMO_WORKSHOPS, toWorkshopRow } from './demo-data'
import { addDemoRounds } from './demo-rounds'
import { houses, workshops } from './schema'

/**
 * Adds the sample houses and classes that are not there yet, with their dates. A house with a
 * teacher is left to that teacher.
 */
export async function addMissingDemo(): Promise<number> {
  const added = await db.transaction(async (tx) => {
    await tx
      .insert(houses)
      .values([...DEMO_HOUSES])
      .onConflictDoNothing({ target: houses.slug })
    const saved = await tx
      .select({ id: houses.id, slug: houses.slug })
      .from(houses)
      .where(isNull(houses.ownerId))
    const houseIds = new Map(saved.map(({ id, slug }) => [slug, id]))

    const open = DEMO_WORKSHOPS.filter(({ houseSlug }) => houseIds.has(houseSlug))
    if (open.length === 0) return []

    return tx
      .insert(workshops)
      .values(open.map((workshop) => toWorkshopRow(workshop, houseIds)))
      .onConflictDoNothing({ target: workshops.slug })
      .returning({ id: workshops.id })
  })
  await addDemoRounds()
  return added.length
}
