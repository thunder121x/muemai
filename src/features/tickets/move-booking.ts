import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db/client'
import { bookings, workshopRounds } from '@/db/schema'
import { getBookingCutoff } from '@/features/booking/cutoff'
import { bookingIdSchema } from '@/features/booking/schemas'
import {
  countAllSeatsLeft,
  isRoundOn,
  lockPerson,
  lockRound,
  type Transaction,
} from '@/features/booking/seats'
import { canMove } from './can-move'

export const moveSchema = z.object({ bookingId: bookingIdSchema, roundId: z.uuid().toLowerCase() })

type MoveRequest = z.output<typeof moveSchema> & { userId: string; now?: Date }

/**
 * full: not enough seats on the new date.
 * gone: nobody can book the new date any more.
 * closed: this booking can't be moved (any more).
 */
export type MoveResult = 'moved' | 'full' | 'gone' | 'closed'

/** Moves a paid booking to another date of the same class. The price stays what was paid. */
export async function moveBooking({
  bookingId,
  roundId,
  userId,
  now = new Date(),
}: MoveRequest): Promise<MoveResult> {
  return db.transaction(async (tx) => {
    await lockPerson(tx, userId)
    const booking = await findMovable(tx, bookingId, userId, now)
    if (!booking || booking.roundId === roundId) return 'closed'

    // Always in the same order, so two people who swap dates never wait for each other.
    const locked = new Map<string, Awaited<ReturnType<typeof lockRound>>>()
    for (const id of [booking.roundId, roundId].toSorted()) locked.set(id, await lockRound(tx, id))
    const [from, to] = [locked.get(booking.roundId), locked.get(roundId)]
    // The teacher may have cancelled either date in the meantime.
    if (!from) return 'closed'
    if (!to || to.workshopId !== from.workshopId) return 'gone'
    if (to.startsAt <= getBookingCutoff(now)) return 'gone'
    if (booking.people > (await countAllSeatsLeft(tx, to, now))) return 'full'

    await tx
      .update(bookings)
      // A friend who has the link was promised the old date.
      .set({ roundId, movedAt: now, transferTokenHash: null })
      .where(eq(bookings.id, bookingId))
    return 'moved'
  })
}

async function findMovable(tx: Transaction, bookingId: string, userId: string, now: Date) {
  const [booking] = await tx
    .select({
      roundId: bookings.roundId,
      people: bookings.people,
      movedAt: bookings.movedAt,
      startsAt: workshopRounds.startsAt,
    })
    .from(bookings)
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.userId, userId),
        eq(bookings.status, 'confirmed'),
        isRoundOn,
      ),
    )
  return booking && canMove(booking, now) ? booking : undefined
}
