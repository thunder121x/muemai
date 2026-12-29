import { and, eq, exists, gt, inArray, isNotNull, lte, not, or } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db/client'
import { bookingGuests, bookings, houses, workshopRounds, workshops } from '@/db/schema'
import { isRoundOn } from '@/features/booking/seats'
import { getOldestEnd } from './check-in-window'
import { isColorGiven, wasColorGiven } from './class-over'

export const finishClassSchema = z.object({ roundId: z.uuid() })

type FinishClass = z.output<typeof finishClassSchema> & { teacherId: string; now?: Date }

/** nobody: no one was checked in. gone: not their class, not started, cancelled or too old. */
export type FinishClassResult = 'finished' | 'nobody' | 'gone'

/** Gives the people who came their stain. The first time counts, also when
 * the color came by itself, so a stain never changes its date. */
export async function finishClass({
  roundId,
  teacherId,
  now = new Date(),
}: FinishClass): Promise<FinishClassResult> {
  const ownRounds = db
    .select({ id: workshopRounds.id })
    .from(workshopRounds)
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .where(eq(houses.ownerId, teacherId))
  const isOwnStarted = and(
    eq(workshopRounds.id, roundId),
    inArray(workshopRounds.id, ownRounds),
    isRoundOn,
    lte(workshopRounds.startsAt, now),
    gt(workshopRounds.endsAt, getOldestEnd(now)),
  )
  const presentPeople = db
    .select({ id: bookings.id })
    .from(bookings)
    .leftJoin(bookingGuests, eq(bookingGuests.bookingId, bookings.id))
    .where(
      and(
        eq(bookings.roundId, workshopRounds.id),
        eq(bookings.status, 'confirmed'),
        or(isNotNull(bookings.checkedInAt), isNotNull(bookingGuests.checkedInAt)),
      ),
    )

  const finished = await db
    .update(workshopRounds)
    .set({ finishedAt: now })
    .where(and(isOwnStarted, not(isColorGiven(now)!), exists(presentPeople)))
    .returning({ id: workshopRounds.id })
  if (finished.length > 0) return 'finished'

  const [round] = await db
    .select({ endsAt: workshopRounds.endsAt, finishedAt: workshopRounds.finishedAt })
    .from(workshopRounds)
    .where(isOwnStarted)
  if (!round) return 'gone'
  return wasColorGiven(round, now) ? 'finished' : 'nobody'
}
