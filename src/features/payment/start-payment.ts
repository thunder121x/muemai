import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings } from '@/db/schema'
import { getBooking, type BookingDetail } from '@/features/booking/queries'
import { countSeatsLeft, lockPerson, lockRound } from '@/features/booking/seats'
import type { Locale } from '@/i18n/routing'
import { formatRoundStart } from '@/lib/format'
import { requireStripe, stripe } from '@/lib/stripe'
import { cancelPayment } from './cancel-payment'
import { createCheckoutSession, getKeptUntil } from './checkout-session'
import { settlePayment } from './settle-payment'

type StartRequest = { bookingId: string; userId: string; locale: Locale; now?: Date }

export type StartPaymentResult =
  | { status: 'pay'; url: string }
  | { status: 'paid' }
  | { status: 'expired' }
  /** The Stripe keys are not set. */
  | { status: 'unavailable' }

/** Opens Stripe's payment page for a hold, or returns the one that is already open. */
export async function startPayment(request: StartRequest): Promise<StartPaymentResult> {
  const { bookingId, userId, locale, now = new Date() } = request
  if (!stripe) return { status: 'unavailable' }

  const booking = await getBooking(bookingId, userId, locale, now)
  if (booking?.status === 'confirmed') return { status: 'paid' }
  if (booking?.checkoutSessionId) {
    const result = await continuePayment(booking, booking.checkoutSessionId)
    // The seats can outlast the page, for example after adding money to the wallet.
    if (result.status !== 'closed') return result
  }
  if (!booking?.isHeld || booking.startsAt <= now) return { status: 'expired' }

  const session = await createSession(booking, locale, now)
  if (await saveSession(booking, userId, session.id, now)) {
    return { status: 'pay', url: session.url }
  }

  // The booking changed in the meantime, for example in another tab.
  await cancelPayment(session.id)
  const current = await getBooking(bookingId, userId, locale, now)
  if (!current?.checkoutSessionId) return { status: 'expired' }
  const result = await continuePayment(current, current.checkoutSessionId)
  return result.status === 'closed' ? { status: 'expired' } : result
}

/** closed: that page can't be paid any more, but the seats are still theirs. */
async function continuePayment(
  { isHeld }: BookingDetail,
  sessionId: string,
): Promise<StartPaymentResult | { status: 'closed' }> {
  const session = await requireStripe().checkout.sessions.retrieve(sessionId)
  if (isHeld && session.status === 'open' && session.url) return { status: 'pay', url: session.url }

  if (isHeld && session.status === 'expired') return { status: 'closed' }

  const outcome = await settlePayment(sessionId)
  return { status: outcome === 'confirmed' ? 'paid' : 'expired' }
}

function createSession(booking: BookingDetail, locale: Locale, now: Date) {
  const { id, people, priceSatang, workshop, startsAt, booker } = booking
  const page = `/checkout/${id}`

  return createCheckoutSession({
    locale,
    email: booker.email,
    metadata: { bookingId: id },
    item: {
      name: workshop.title,
      description: `${workshop.house} · ${formatRoundStart(startsAt, locale)}`,
      satang: priceSatang,
      quantity: people,
    },
    successPath: page,
    cancelPath: page,
    now,
  })
}

/**
 * Ties the payment page to the booking and keeps the seats for as long as it is open.
 * Returns false if the booking is no longer the one the page was made for.
 */
async function saveSession(
  { id, people, priceSatang, roundId, checkoutSessionId: oldSessionId }: BookingDetail,
  userId: string,
  checkoutSessionId: string,
  now: Date,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    await lockPerson(tx, userId)
    const round = await lockRound(tx, roundId)
    // The hold may have just run out, so check that nobody else took the seats.
    if (!round || people > (await countSeatsLeft(tx, round, userId, now))) return false

    const [hold] = await tx
      .select({ createdAt: bookings.createdAt, heldUntil: bookings.heldUntil })
      .from(bookings)
      .where(eq(bookings.id, id))
    if (!hold) return false

    const saved = await tx
      .update(bookings)
      .set({ checkoutSessionId, heldUntil: getKeptUntil(hold, now) })
      .where(
        and(
          eq(bookings.id, id),
          eq(bookings.status, 'held'),
          eq(bookings.people, people),
          eq(bookings.priceSatang, priceSatang),
          eq(bookings.roundId, roundId),
          oldSessionId
            ? eq(bookings.checkoutSessionId, oldSessionId)
            : isNull(bookings.checkoutSessionId),
        ),
      )
      .returning({ id: bookings.id })
    return saved.length === 1
  })
}
