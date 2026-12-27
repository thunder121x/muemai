import { and, eq, gt, inArray, lte } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db/client'
import { bookingGuests, bookings, houses, workshopRounds, workshops } from '@/db/schema'
import { bookingIdSchema } from '@/features/booking/schemas'
import { isRoundOn } from '@/features/booking/seats'
import { getLatestStart, getOldestEnd } from './check-in-window'

/** The person who booked is number 1. Their guests follow. */
export const BOOKER_POSITION = 1

export const checkInSchema = z.object({
  bookingId: bookingIdSchema,
  position: z.number().int().min(BOOKER_POSITION).max(100),
  isPresent: z.boolean(),
})

type CheckIn = z.output<typeof checkInSchema> & { teacherId: string; now?: Date }

/** Returns false when nothing changed: not their class, not open, cancelled, or no such person. */
export async function checkIn({
  bookingId,
  position,
  isPresent,
  teacherId,
  now = new Date(),
}: CheckIn): Promise<boolean> {
  const ownOpenRounds = db
    .select({ id: workshopRounds.id })
    .from(workshopRounds)
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .where(
      and(
        eq(houses.ownerId, teacherId),
        isRoundOn,
        lte(workshopRounds.startsAt, getLatestStart(now)),
        gt(workshopRounds.endsAt, getOldestEnd(now)),
      ),
    )
  const isOwnBooking = and(
    eq(bookings.id, bookingId),
    eq(bookings.status, 'confirmed'),
    inArray(bookings.roundId, ownOpenRounds),
  )
  const change = { checkedInAt: isPresent ? now : null }

  const saved =
    position === BOOKER_POSITION
      ? await db.update(bookings).set(change).where(isOwnBooking).returning({ id: bookings.id })
      : await db
          .update(bookingGuests)
          .set(change)
          .where(
            and(
              eq(bookingGuests.position, position),
              inArray(
                bookingGuests.bookingId,
                db.select({ id: bookings.id }).from(bookings).where(isOwnBooking),
              ),
            ),
          )
          .returning({ id: bookingGuests.bookingId })
  return saved.length === 1
}
