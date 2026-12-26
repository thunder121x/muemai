'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { getSession } from '@/features/auth/session'
import { cancelPayment } from '@/features/payment/cancel-payment'
import { settleOwnPayment } from '@/features/payment/unfinished'
import { describeError } from '@/lib/describe-error'
import { saveGuests, type SaveGuestsResult } from './guests'
import { holdSeats, type HoldResult } from './hold'
import { bookingIdSchema, guestsSchema, holdSchema } from './schemas'

type Failure = 'failed' | 'signedOut'

/** Pages kept in the browser's history would show the seats and names from before. */
const forgetOpenPages = () => revalidatePath('/', 'layout')

/** Server actions can be called by anyone with any input, so each one checks both. */
export async function startBooking(input: unknown): Promise<HoldResult | { status: Failure }> {
  const request = holdSchema.safeParse(input)
  if (!request.success) return { status: 'failed' }

  const session = await getSession()
  if (!session) return { status: 'signedOut' }

  try {
    const paidId = await settleOwnPayment(session.user.id)
    const result: HoldResult = paidId
      ? { status: 'held', bookingId: paidId }
      : await holdSeats({ ...request.data, userId: session.user.id })
    forgetOpenPages()
    if (result.status !== 'held') return result

    const { bookingId, replacedSessionId } = result
    if (replacedSessionId) after(() => cancelPayment(replacedSessionId))
    return { status: 'held', bookingId }
  } catch (error) {
    console.error('Could not hold seats', describeError(error))
    return { status: 'failed' }
  }
}

export async function submitGuests(
  bookingId: unknown,
  input: unknown,
): Promise<SaveGuestsResult | Failure> {
  const id = bookingIdSchema.safeParse(bookingId)
  const request = guestsSchema.safeParse(input)
  if (!id.success || !request.success) return 'invalid'

  const session = await getSession()
  if (!session) return 'signedOut'

  try {
    const result = await saveGuests({
      ...request.data,
      bookingId: id.data,
      userId: session.user.id,
    })
    forgetOpenPages()
    return result
  } catch (error) {
    console.error('Could not save guests', describeError(error))
    return 'failed'
  }
}
