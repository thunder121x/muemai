import { and, eq, gt, inArray, isNull } from 'drizzle-orm'
import { db } from './client'
import { DEMO_WORKSHOPS, getDemoRounds } from './demo-data'
import { houses, workshopRounds, workshops } from './schema'

/**
 * Adds the next weeks to the sample classes, so an online demo never runs out of dates. Dates
 * that are already there stay as they are. A house with a teacher is left to that teacher.
 */
export async function addDemoRounds(now = new Date()): Promise<number> {
  const slugs = DEMO_WORKSHOPS.map(({ slug }) => slug)
  const found = await db
    .select({ id: workshops.id, slug: workshops.slug })
    .from(workshops)
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .where(and(inArray(workshops.slug, slugs), isNull(houses.ownerId)))
  const ids = new Map(found.map(({ id, slug }) => [slug, id]))

  // The database allows a cancelled date to be opened again, but that is up to people.
  const saved = await db
    .select({ workshopId: workshopRounds.workshopId, startsAt: workshopRounds.startsAt })
    .from(workshopRounds)
    .where(
      and(inArray(workshopRounds.workshopId, [...ids.values()]), gt(workshopRounds.startsAt, now)),
    )
  const getKey = (workshopId: string, startsAt: Date) => `${workshopId} ${startsAt.getTime()}`
  const taken = new Set(saved.map(({ workshopId, startsAt }) => getKey(workshopId, startsAt)))

  const rounds = DEMO_WORKSHOPS.flatMap(({ slug, firstRound }) => {
    const workshopId = ids.get(slug)
    if (!workshopId) return []
    return getDemoRounds(firstRound, now)
      .filter(({ startsAt }) => !taken.has(getKey(workshopId, startsAt)))
      .map((round) => ({ ...round, workshopId }))
  })
  if (rounds.length === 0) return 0

  const added = await db
    .insert(workshopRounds)
    .values(rounds)
    .onConflictDoNothing()
    .returning({ id: workshopRounds.id })
  return added.length
}
