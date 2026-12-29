import { eq } from 'drizzle-orm'
import { bookings } from '@/db/schema'
import { releaseBooking } from '@/features/booking/hold'
import type { Transaction } from '@/features/booking/seats'
import { addRefund } from '@/features/wallet/entries'

type Refund = {
  bookingId: string
  /** A sent ticket is refunded to whoever paid. */
  payerId: string
  refundSatang: number
  isToWallet: boolean
  cancelledAt: Date | null
  now: Date
}

/**
 * Cancels a paid booking and saves what is owed. Into the wallet, the money moves right here.
 * To a card, it still has to be sent.
 */
export async function recordRefund(tx: Transaction, refund: Refund): Promise<void> {
  const { bookingId, payerId, refundSatang, cancelledAt, now } = refund
  const isRefundToWallet = refund.isToWallet && refundSatang > 0
  if (isRefundToWallet) {
    await addRefund(tx, { userId: payerId, bookingId, amountSatang: refundSatang, now })
  }
  await tx
    .update(bookings)
    .set({
      refundSatang,
      cancelledAt,
      ...(isRefundToWallet && { isRefundToWallet, refundedAt: now }),
    })
    .where(eq(bookings.id, bookingId))
  await releaseBooking(tx, bookingId, 'cancelled')
}
