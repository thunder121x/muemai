import { and, eq, gt, lt } from 'drizzle-orm'
import type { z } from 'zod'
import { db } from '@/db/client'
import { bookings, houses, workshopRounds, workshops } from '@/db/schema'
import { getBookingCutoff } from '@/features/booking/cutoff'
import { isRoundOn, seatsTaken, takesSeats, type Transaction } from '@/features/booking/seats'
import type { cancelRoundSchema, changeSeatsSchema, openRoundSchema } from './schemas'

const MINUTE_MS = 60_000
const MAX_AHEAD_MS = 366 * 24 * 60 * MINUTE_MS

type ByTeacher<Input> = Input & { userId: string; now?: Date }

/** gone: not theirs, already started or already cancelled. */
export type OpenRoundResult = 'opened' | 'tooSoon' | 'tooFar' | 'overlap' | 'gone'

/** Adds a date for an approved class. It lasts as long as the class says. */
export async function openRound({
  userId,
  workshopId,
  startsAt,
  capacity,
  now = new Date(),
}: ByTeacher<z.output<typeof openRoundSchema>>): Promise<OpenRoundResult> {
  if (startsAt <= getBookingCutoff(now)) return 'tooSoon'
  if (startsAt.getTime() > now.getTime() + MAX_AHEAD_MS) return 'tooFar'

  return db.transaction(async (tx) => {
    const [house] = await tx
      .select({ id: houses.id })
      .from(houses)
      .where(eq(houses.ownerId, userId))
      // Two new dates at once run one after the other, so neither misses the other.
      .for('no key update')
    if (!house) return 'gone'

    const [workshop] = await tx
      .select({ durationMinutes: workshops.durationMinutes })
      .from(workshops)
      .where(and(eq(workshops.id, workshopId), eq(workshops.houseId, house.id)))
    if (!workshop) return 'gone'

    const endsAt = new Date(startsAt.getTime() + workshop.durationMinutes * MINUTE_MS)
    const [other] = await tx
      .select({ id: workshopRounds.id })
      .from(workshopRounds)
      .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
      .where(
        and(
          eq(workshops.houseId, house.id),
          isRoundOn,
          lt(workshopRounds.startsAt, endsAt),
          gt(workshopRounds.endsAt, startsAt),
        ),
      )
      .limit(1)
    if (other) return 'overlap'

    await tx.insert(workshopRounds).values({ workshopId, startsAt, endsAt, capacity })
    return 'opened'
  })
}

export type ChangeSeatsResult =
  | { status: 'changed' | 'gone' }
  /** Fewer seats than people who booked or are paying. */
  | { status: 'tooFew'; taken: number }

export async function changeSeats({
  userId,
  roundId,
  capacity,
  now = new Date(),
}: ByTeacher<z.output<typeof changeSeatsSchema>>): Promise<ChangeSeatsResult> {
  return db.transaction(async (tx) => {
    if (!(await lockOwnRound(tx, roundId, userId, now))) return { status: 'gone' }

    const [booked] = await tx
      .select({ taken: seatsTaken })
      .from(bookings)
      .where(and(eq(bookings.roundId, roundId), takesSeats(now)))
    const taken = booked?.taken ?? 0
    if (capacity < taken) return { status: 'tooFew', taken }

    await tx.update(workshopRounds).set({ capacity }).where(eq(workshopRounds.id, roundId))
    return { status: 'changed' }
  })
}

export type CancelRoundResult = 'cancelled' | 'needReason' | 'gone'

/**
 * Closes the date first, so nobody can book or finish paying. The people who already booked
 * are taken care of afterwards by `closeCancelledRounds`, which never needs this lock.
 */
export async function cancelRound({
  userId,
  roundId,
  reason,
  now = new Date(),
}: ByTeacher<z.output<typeof cancelRoundSchema>>): Promise<CancelRoundResult> {
  return db.transaction(async (tx) => {
    if (!(await lockOwnRound(tx, roundId, userId, now))) return 'gone'

    // Someone who is paying right now needs to hear why as well.
    const isTaken = and(eq(bookings.roundId, roundId), takesSeats(now))
    if (!reason && (await tx.$count(bookings, isTaken)) > 0) return 'needReason'

    await tx
      .update(workshopRounds)
      .set({ cancelledAt: now, cancelReason: reason || null })
      .where(eq(workshopRounds.id, roundId))
    return 'cancelled'
  })
}

/** Same lock as booking, so the number of people can't change meanwhile. */
async function lockOwnRound(tx: Transaction, roundId: string, userId: string, now: Date) {
  const [round] = await tx
    .select({ id: workshopRounds.id })
    .from(workshopRounds)
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .where(
      and(
        eq(workshopRounds.id, roundId),
        eq(houses.ownerId, userId),
        isRoundOn,
        gt(workshopRounds.startsAt, now),
      ),
    )
    .for('no key update', { of: workshopRounds })
  return round
}
