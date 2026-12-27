import { and, eq, gt, isNotNull, isNull, or } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings } from '@/db/schema'
import { describeError } from '@/lib/describe-error'
import { stripe } from '@/lib/stripe'
import { closeCancelledRounds, finishPayments } from './close-cancelled-rounds'
import { settlePayment } from './settle-payment'

/**
 * Finds out whether this person has just paid, before their hold is changed or replaced.
 * Returns the booking if it is now confirmed, so nobody pays for the same class twice.
 */
export async function settleOwnPayment(userId: string): Promise<string | undefined> {
  if (!stripe) return undefined
  const [booking] = await db
    .select({ id: bookings.id, sessionId: bookings.checkoutSessionId })
    .from(bookings)
    .where(
      and(
        eq(bookings.userId, userId),
        eq(bookings.status, 'held'),
        isNotNull(bookings.checkoutSessionId),
      ),
    )
  if (!booking?.sessionId) return undefined

  try {
    return (await settlePayment(booking.sessionId)) === 'confirmed' ? booking.id : undefined
  } catch (error) {
    // Booking still works without Stripe. A payment found later is confirmed or given back.
    console.error('Could not check a payment', describeError(error))
    return undefined
  }
}

/**
 * Tries again to give back money that is still owed, to everyone or to one person.
 * Returns how many could not be done.
 */
export async function retryRefunds(userId?: string): Promise<{ done: number; failed: number }> {
  // A cancelled class may have stopped halfway, with people still booked.
  const { unpaid, failed: notClosed } = await closeCancelledRounds({ userId })
  // What is owed is found below, together with older refunds.
  await finishPayments({ owed: [], unpaid })
  const owed = await db
    .select({ id: bookings.id, sessionId: bookings.checkoutSessionId })
    .from(bookings)
    .where(
      and(
        or(
          eq(bookings.status, 'released'),
          and(eq(bookings.status, 'cancelled'), gt(bookings.refundSatang, 0)),
        ),
        isNotNull(bookings.paidAt),
        isNull(bookings.refundedAt),
        // A sent ticket is refunded to the person who paid, so they can ask for it too.
        userId ? or(eq(bookings.userId, userId), eq(bookings.paidByUserId, userId)) : undefined,
      ),
    )

  let failed = 0
  for (const { id, sessionId } of owed) {
    try {
      if (sessionId) await settlePayment(sessionId)
    } catch (error) {
      failed += 1
      console.error(`Could not refund booking ${id}`, describeError(error))
    }
  }
  return { done: owed.length - failed, failed: failed + notClosed }
}
