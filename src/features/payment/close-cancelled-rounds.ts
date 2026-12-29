import { and, eq, inArray, isNotNull, or, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, workshopRounds } from '@/db/schema'
import { releaseBooking } from '@/features/booking/hold'
import { lockPerson } from '@/features/booking/seats'
import { describeError } from '@/lib/describe-error'
import { stripe } from '@/lib/stripe'
import { cancelPayment } from './cancel-payment'
import { recordRefund } from './record-refund'
import { settlePayment } from './settle-payment'

/** Payment pages to deal with after the bookings are closed. */
export type OpenPayments = {
  owed: readonly string[]
  unpaid: readonly string[]
  /** Bookings that could not be closed this time. */
  failed: number
}

const isActive = and(
  inArray(bookings.status, ['held', 'confirmed']),
  isNotNull(workshopRounds.cancelledAt),
)

/**
 * Takes everyone out of rounds that the teacher cancelled: all of them, or those of one round
 * or person. Everyone who paid is owed the full amount, however late it is. This can run again
 * at any time, so a cancellation that stopped halfway is finished later.
 */
export async function closeCancelledRounds({
  roundId,
  userId,
}: { roundId?: string; userId?: string } = {}): Promise<OpenPayments> {
  const active = await db
    .select({ id: bookings.id })
    .from(bookings)
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .where(
      and(
        isActive,
        roundId ? eq(bookings.roundId, roundId) : undefined,
        userId ? or(eq(bookings.userId, userId), eq(bookings.paidByUserId, userId)) : undefined,
      ),
    )

  const closed: Awaited<ReturnType<typeof closeBooking>>[] = []
  let failed = 0
  for (const { id } of active) {
    try {
      closed.push(await closeBooking(id))
    } catch (error) {
      // One problem must not keep the others from their money.
      failed += 1
      console.error(`Could not close booking ${id}`, describeError(error))
    }
  }
  const getSessions = (isOwed: boolean) =>
    closed.flatMap((booking) =>
      booking?.sessionId && booking.isOwed === isOwed ? [booking.sessionId] : [],
    )
  return { owed: getSessions(true), unpaid: getSessions(false), failed }
}

/** One person at a time, with the same lock as their own cancelling, sending and paying. */
async function closeBooking(id: string) {
  return db.transaction(async (tx) => {
    const [found] = await tx
      .select({ userId: bookings.userId })
      .from(bookings)
      .where(eq(bookings.id, id))
    if (!found) return null

    await lockPerson(tx, found.userId)
    const [booking] = await tx
      .select({
        status: bookings.status,
        people: bookings.people,
        priceSatang: bookings.priceSatang,
        sessionId: bookings.checkoutSessionId,
        isPaidFromWallet: bookings.isPaidFromWallet,
        payerId: sql<string>`coalesce(${bookings.paidByUserId}, ${bookings.userId})`,
        cancelledAt: workshopRounds.cancelledAt,
      })
      .from(bookings)
      .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
      .where(and(eq(bookings.id, id), isActive))
      // Also waits for a friend who is just taking over the ticket.
      .for('update', { of: bookings })
    if (!booking) return null

    const isOwed = booking.status === 'confirmed'
    if (isOwed) {
      const { payerId, cancelledAt, isPaidFromWallet: isToWallet } = booking
      const refundSatang = booking.priceSatang * booking.people
      const now = new Date()
      await recordRefund(tx, { bookingId: id, payerId, refundSatang, isToWallet, cancelledAt, now })
    } else {
      await releaseBooking(tx, id)
    }
    return { sessionId: booking.sessionId, isOwed }
  })
}

/** Sends the money back. What fails stays owed, and `retryRefunds` sends it later. */
export async function finishPayments({
  owed,
  unpaid,
}: Pick<OpenPayments, 'owed' | 'unpaid'>): Promise<void> {
  if (!stripe) return
  for (const sessionId of unpaid) await cancelPayment(sessionId)
  for (const sessionId of owed) {
    try {
      await settlePayment(sessionId)
    } catch (error) {
      console.error('Could not refund a cancelled class', describeError(error))
    }
  }
}
