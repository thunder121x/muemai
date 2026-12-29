import { and, eq, gt, isNull, ne, or, sql, type SQL } from 'drizzle-orm'
import type { db } from '@/db/client'
import { bookings, user, workshopRounds, workshops } from '@/db/schema'
import { getBookingCutoff } from './cutoff'

/** Not cancelled by the teacher. */
export const isRoundOn = isNull(workshopRounds.cancelledAt)

/** Rounds that anyone can still book. */
export const isRoundBookable = (now: Date) =>
  and(isRoundOn, gt(workshopRounds.startsAt, getBookingCutoff(now)))

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

/** Bookings that use up seats: confirmed ones, and holds that have not run out. */
export const takesSeats = (now: Date, exceptHoldOf?: string) =>
  or(
    eq(bookings.status, 'confirmed'),
    and(
      eq(bookings.status, 'held'),
      gt(bookings.heldUntil, now),
      exceptHoldOf ? ne(bookings.userId, exceptHoldOf) : undefined,
    ),
  )

export const seatsTaken = sql<number>`coalesce(sum(${bookings.people}), 0)::int`

/*
 * Locks are taken in this order everywhere: first the person, so their own requests run one
 * at a time, then the round, so nobody else can count its seats until the change is saved.
 */
export const lockPerson = (tx: Transaction, userId: string) =>
  tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for('no key update')

/** Finds nothing once the round is cancelled, so it can't be booked, paid for or confirmed. */
export async function lockRound(tx: Transaction, roundId: string) {
  const [round] = await tx
    .select({
      id: workshopRounds.id,
      workshopId: workshopRounds.workshopId,
      startsAt: workshopRounds.startsAt,
      capacity: workshopRounds.capacity,
      priceSatang: workshops.priceSatang,
    })
    .from(workshopRounds)
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .where(and(eq(workshopRounds.id, roundId), isRoundOn))
    .for('no key update', { of: workshopRounds })
  return round
}

type LockedRound = NonNullable<Awaited<ReturnType<typeof lockRound>>>

/** Free seats in a locked round, counting the ones this person holds as free. */
export const countSeatsLeft = (tx: Transaction, round: LockedRound, userId: string, now: Date) =>
  countFreeSeats(tx, round, takesSeats(now, userId))

/** Free seats in a locked round. Every running hold counts, whoever has it. */
export const countAllSeatsLeft = (tx: Transaction, round: LockedRound, now: Date) =>
  countFreeSeats(tx, round, takesSeats(now))

async function countFreeSeats(
  tx: Transaction,
  round: LockedRound,
  isTaken: SQL | undefined,
): Promise<number> {
  const [taken] = await tx
    .select({ seats: seatsTaken })
    .from(bookings)
    .where(and(eq(bookings.roundId, round.id), isTaken))
  return Math.max(0, round.capacity - (taken?.seats ?? 0))
}
