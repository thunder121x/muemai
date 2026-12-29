import { and, eq } from 'drizzle-orm'
import Stripe from 'stripe'
import { db } from '@/db/client'
import { bookings } from '@/db/schema'
import { releaseBooking } from '@/features/booking/hold'
import { bookingIdSchema } from '@/features/booking/schemas'
import { countSeatsLeft, lockPerson, lockRound, type Transaction } from '@/features/booking/seats'
import { requireStripe } from '@/lib/stripe'

/** unknown: the payment is not for a booking in this database, so it is left alone. */
export type PaymentOutcome = 'confirmed' | 'cancelled' | 'refunded' | 'unpaid' | 'unknown'

type Payment = { sessionId: string; paymentIntentId: string; amount: number; currency: string }

/**
 * Turns a finished payment into a confirmed booking, or gives the money back if the seats are
 * gone. Stripe's webhook and the page after paying both call this, possibly at the same time
 * and more than once. The answer always comes from Stripe, never from who is asking.
 */
export async function settlePayment(sessionId: string, now = new Date()): Promise<PaymentOutcome> {
  const session = await requireStripe().checkout.sessions.retrieve(sessionId)
  if (session.payment_status !== 'paid') return 'unpaid'

  const bookingId = bookingIdSchema.safeParse(session.metadata?.bookingId)
  if (!bookingId.success) return 'unknown'

  const paymentIntentId =
    typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id
  if (!paymentIntentId) throw new Error('A paid session has no payment')

  const payment = {
    sessionId,
    paymentIntentId,
    amount: session.amount_total ?? 0,
    currency: session.currency ?? '',
  }
  const outcome = await db.transaction((tx) => recordPayment(tx, bookingId.data, payment, now))
  if (typeof outcome === 'string') return outcome

  await sendRefund(payment, outcome.owedSatang)
  return 'refunded'
}

async function recordPayment(
  tx: Transaction,
  bookingId: string,
  payment: Payment,
  now: Date,
): Promise<PaymentOutcome | { owedSatang: number }> {
  const findBooking = () => tx.select().from(bookings).where(eq(bookings.id, bookingId))
  const [found] = await findBooking()
  if (!found) return 'unknown'

  await lockPerson(tx, found.userId)
  // Read again: it may have changed while waiting for the lock.
  const [booking] = await findBooking()
  if (!booking) return 'unknown'
  if (booking.checkoutSessionId !== payment.sessionId) return { owedSatang: payment.amount }
  if (booking.status === 'confirmed') return 'confirmed'
  if (booking.refundedAt || booking.isRefundToWallet) return 'refunded'
  if (booking.status === 'cancelled') {
    return booking.refundSatang ? { owedSatang: booking.refundSatang } : 'cancelled'
  }

  const paid = { paidAt: now, paymentIntentId: payment.paymentIntentId }
  if (await canConfirm(tx, booking, payment, now)) {
    await tx
      .update(bookings)
      .set({ ...paid, status: 'confirmed' })
      .where(eq(bookings.id, bookingId))
    return 'confirmed'
  }

  await tx.update(bookings).set(paid).where(eq(bookings.id, bookingId))
  await releaseBooking(tx, bookingId)
  return { owedSatang: payment.amount }
}

/** A payment can arrive after the hold ran out. It still counts if the seats are free. */
async function canConfirm(
  tx: Transaction,
  booking: typeof bookings.$inferSelect,
  { amount, currency }: Payment,
  now: Date,
): Promise<boolean> {
  if (booking.status !== 'held') return false
  if (amount !== booking.priceSatang * booking.people || currency !== 'thb') return false

  const round = await lockRound(tx, booking.roundId)
  if (!round) return false
  return booking.people <= (await countSeatsLeft(tx, round, booking.userId, now))
}

/**
 * Sends back what is owed, once. Stripe would accept half of a payment twice, so this first
 * looks at what was already sent. The key covers two calls at the same moment: both have seen
 * the same refunds, so Stripe treats them as one. After a failed refund the key is a new one.
 */
async function sendRefund({ sessionId, paymentIntentId }: Payment, owedSatang: number) {
  const { refunds } = requireStripe()
  const { data } = await refunds.list({ payment_intent: paymentIntentId, limit: 100 })
  const sentSatang = data
    .filter(({ status }) => !hasFailed(status))
    .reduce((total, { amount }) => total + amount, 0)

  if (sentSatang < owedSatang) {
    try {
      const { status } = await refunds.create(
        { payment_intent: paymentIntentId, amount: owedSatang - sentSatang },
        { idempotencyKey: `refund-${sessionId}-${data.length}` },
      )
      if (hasFailed(status)) throw new Error('Stripe could not refund')
    } catch (error) {
      if (!isAlreadyRefunded(error)) throw error
    }
  }
  await db
    .update(bookings)
    .set({ refundedAt: new Date() })
    .where(eq(bookings.checkoutSessionId, sessionId))
}

const hasFailed = (status: string | null) => status === 'failed' || status === 'canceled'

const isAlreadyRefunded = (error: unknown) =>
  error instanceof Stripe.errors.StripeError && error.code === 'charge_already_refunded'

/** A bank can turn down a refund days later. The money is then owed again. */
export async function reopenRefund(paymentIntentId: string): Promise<void> {
  const reopened = await db
    .update(bookings)
    .set({ refundedAt: null })
    .where(and(eq(bookings.paymentIntentId, paymentIntentId), eq(bookings.isRefundToWallet, false)))
    .returning({ id: bookings.id })
  for (const { id } of reopened) console.error(`A refund failed at the bank for booking ${id}`)
}
