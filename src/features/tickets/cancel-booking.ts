import { and, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, workshopRounds } from '@/db/schema'
import { releaseBooking } from '@/features/booking/hold'
import { isRoundOn, lockPerson } from '@/features/booking/seats'
import { settlePayment } from '@/features/payment/settle-payment'
import { getRefundSatang } from '@/features/workshops/refund'
import { describeError } from '@/lib/describe-error'

type CancelRequest = {
  bookingId: string
  userId: string
  /** What the page promised. Nothing is cancelled if the amount is different by now. */
  expectedRefund: number
  now?: Date
}

/**
 * changed: the refund is no longer the one that was shown.
 * closed: the class has started, or there is no such paid booking.
 */
export type CancelResult = 'cancelled' | 'changed' | 'closed'

/** Gives up a paid booking and sends back what the refund rules promise. */
export async function cancelBooking(request: CancelRequest): Promise<CancelResult> {
  const { result, sessionId } = await saveCancellation(request)
  if (!sessionId) return result

  try {
    await settlePayment(sessionId)
  } catch (error) {
    // The amount owed is saved, so `retryRefunds` and the next visit send it.
    console.error('Could not refund a cancelled booking', describeError(error))
  }
  return result
}

async function saveCancellation({
  bookingId,
  userId,
  expectedRefund,
  now = new Date(),
}: CancelRequest): Promise<{ result: CancelResult; sessionId?: string | null }> {
  return db.transaction(async (tx) => {
    await lockPerson(tx, userId)
    const [booking] = await tx
      .select({
        people: bookings.people,
        priceSatang: bookings.priceSatang,
        sessionId: bookings.checkoutSessionId,
        startsAt: workshopRounds.startsAt,
      })
      .from(bookings)
      .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
      .where(
        and(
          eq(bookings.id, bookingId),
          eq(bookings.userId, userId),
          eq(bookings.status, 'confirmed'),
          // The teacher's own cancellation gives back everything, so this waits for it.
          isRoundOn,
        ),
      )
      .for('no key update', { of: workshopRounds })
    if (!booking || booking.startsAt <= now) return { result: 'closed' }

    const refundSatang = getRefundSatang(
      booking.priceSatang * booking.people,
      booking.startsAt,
      now,
    )
    if (refundSatang !== expectedRefund) return { result: 'changed' }

    await tx
      .update(bookings)
      .set({ refundSatang, cancelledAt: now })
      .where(eq(bookings.id, bookingId))
    await releaseBooking(tx, bookingId, 'cancelled')
    return { result: 'cancelled', sessionId: refundSatang > 0 ? booking.sessionId : null }
  })
}
