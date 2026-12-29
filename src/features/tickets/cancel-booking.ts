import { and, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, workshopRounds } from '@/db/schema'
import { isRoundOn, lockPerson, type Transaction } from '@/features/booking/seats'
import { recordRefund } from '@/features/payment/record-refund'
import { settlePayment } from '@/features/payment/settle-payment'
import { getRefundSatang } from '@/features/workshops/refund'
import { describeError } from '@/lib/describe-error'

type CancelRequest = {
  bookingId: string
  userId: string
  /** What the page promised. Nothing is cancelled if the amount is different by now. */
  expectedRefund: number
  /** Only for someone who paid by card. Everything else goes back where it came from. */
  toWallet?: boolean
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

const findBooking = (tx: Transaction, bookingId: string, userId: string) =>
  tx
    .select({
      people: bookings.people,
      priceSatang: bookings.priceSatang,
      sessionId: bookings.checkoutSessionId,
      isPaidFromWallet: bookings.isPaidFromWallet,
      paidByUserId: bookings.paidByUserId,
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

async function saveCancellation({
  bookingId,
  userId,
  expectedRefund,
  toWallet = false,
  now = new Date(),
}: CancelRequest): Promise<{ result: CancelResult; sessionId?: string | null }> {
  return db.transaction(async (tx) => {
    await lockPerson(tx, userId)
    const [booking] = await findBooking(tx, bookingId, userId)
    if (!booking || booking.startsAt <= now) return { result: 'closed' }

    const refundSatang = getRefundSatang(
      booking.priceSatang * booking.people,
      booking.startsAt,
      now,
    )
    if (refundSatang !== expectedRefund) return { result: 'changed' }

    const payerId = booking.paidByUserId ?? userId
    const isToWallet = booking.isPaidFromWallet || (toWallet && payerId === userId)
    const refund = { bookingId, payerId, refundSatang, isToWallet, cancelledAt: now, now }
    await recordRefund(tx, refund)
    const isOwedByCard = refundSatang > 0 && !isToWallet
    return { result: 'cancelled', sessionId: isOwedByCard ? booking.sessionId : null }
  })
}
