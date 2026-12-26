'use server'

import { getLocale } from 'next-intl/server'
import { getSession } from '@/features/auth/session'
import { bookingIdSchema } from '@/features/booking/schemas'
import { describeError } from '@/lib/describe-error'
import { startPayment, type StartPaymentResult } from './start-payment'

export type PayResult = StartPaymentResult | { status: 'failed' | 'signedOut' }

/** Only takes the booking. What it costs comes from the database. */
export async function payForBooking(bookingId: unknown): Promise<PayResult> {
  const id = bookingIdSchema.safeParse(bookingId)
  if (!id.success) return { status: 'failed' }

  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return { status: 'signedOut' }

  try {
    return await startPayment({ bookingId: id.data, userId: session.user.id, locale })
  } catch (error) {
    console.error('Could not start a payment', describeError(error))
    return { status: 'failed' }
  }
}
