import { and, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, houses, workshopRounds, workshops } from '@/db/schema'

/**
 * Which class of this teacher a scanned ticket is for now. The code on a saved picture of a
 * ticket still has the old date after the booking moved to another one.
 */
export async function getScannedRound(bookingId: string, teacherId: string) {
  const [found] = await db
    .select({ roundId: bookings.roundId })
    .from(bookings)
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.status, 'confirmed'),
        eq(houses.ownerId, teacherId),
      ),
    )
  return found?.roundId
}
