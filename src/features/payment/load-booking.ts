import { cache } from 'react'
import { getBooking, type BookingDetail } from '@/features/booking/queries'
import type { Locale } from '@/i18n/routing'
import { describeError } from '@/lib/describe-error'
import { stripe } from '@/lib/stripe'
import { settlePayment } from './settle-payment'

const DAY_MS = 24 * 60 * 60_000

/** The payment page closes when the hold ends. A day later there is nothing new to ask about. */
function mayHaveNews(booking: BookingDetail): boolean {
  const { status, paidAt, refundedAt, refundSatang, heldUntil } = booking
  if (status === 'confirmed' || refundedAt) return false
  if (status === 'cancelled') return Boolean(refundSatang)
  return paidAt !== null || heldUntil.getTime() + DAY_MS > Date.now()
}

/**
 * The booking as it is now. Someone who comes back from paying may arrive before Stripe's
 * webhook does, so this asks Stripe too. Cached because a page and its title both need it.
 */
export const loadBooking = cache(async (id: string, userId: string, locale: Locale) => {
  const booking = await getBooking(id, userId, locale)
  if (!stripe || !booking?.checkoutSessionId || !mayHaveNews(booking)) return booking

  try {
    if ((await settlePayment(booking.checkoutSessionId)) === 'unpaid') return booking
  } catch (error) {
    // The webhook tries again. Until then the page shows what is known.
    console.error('Could not check a payment', describeError(error))
  }
  // Read again even after a failure: the payment may be saved but its refund not sent.
  return getBooking(id, userId, locale)
})
