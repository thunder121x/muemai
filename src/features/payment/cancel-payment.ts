import { describeError } from '@/lib/describe-error'
import { requireStripe } from '@/lib/stripe'

/**
 * Closes a payment page that is no longer needed. This may fail, for example because the
 * visitor has just paid. Then `settlePayment` gives the money back, so nothing is lost.
 */
export async function cancelPayment(sessionId: string): Promise<void> {
  try {
    await requireStripe().checkout.sessions.expire(sessionId)
  } catch (error) {
    console.warn('Could not close a payment page', describeError(error))
  }
}
