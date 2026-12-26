import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings } from '@/db/schema'
import { env } from '@/env'
import { getBooking, type BookingDetail } from '@/features/booking/queries'
import { countSeatsLeft, lockPerson, lockRound } from '@/features/booking/seats'
import { getPathname } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { formatRoundStart } from '@/lib/format'
import { requireStripe, stripe } from '@/lib/stripe'
import { cancelPayment } from './cancel-payment'
import { settlePayment } from './settle-payment'

/** Stripe needs at least 30 minutes. The extra one covers the time the request takes. */
const PAYMENT_MS = 31 * 60_000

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
  if (booking?.checkoutSessionId) return continuePayment(booking, booking.checkoutSessionId)
  if (!booking?.isHeld || booking.startsAt <= now) return { status: 'expired' }

  const session = await createSession(booking, locale, now)
  if (await saveSession(booking, userId, session.id, now)) {
    return { status: 'pay', url: session.url }
  }

  // The booking changed in the meantime, for example in another tab.
  await cancelPayment(session.id)
  const current = await getBooking(bookingId, userId, locale, now)
  return current?.checkoutSessionId
    ? continuePayment(current, current.checkoutSessionId)
    : { status: 'expired' }
}

async function continuePayment(
  { isHeld }: BookingDetail,
  sessionId: string,
): Promise<StartPaymentResult> {
  const session = await requireStripe().checkout.sessions.retrieve(sessionId)
  if (isHeld && session.status === 'open' && session.url) return { status: 'pay', url: session.url }

  const outcome = await settlePayment(sessionId)
  return { status: outcome === 'confirmed' ? 'paid' : 'expired' }
}

const getPaymentEnd = (now: Date) => Math.floor((now.getTime() + PAYMENT_MS) / 1000)

async function createSession(booking: BookingDetail, locale: Locale, now: Date) {
  const { id, people, priceSatang, workshop, startsAt, booker } = booking
  const page = new URL(getPathname({ href: `/checkout/${id}`, locale }), env.BETTER_AUTH_URL).href

  const session = await requireStripe().checkout.sessions.create({
    mode: 'payment',
    locale,
    customer_email: booker.email,
    client_reference_id: id,
    metadata: { bookingId: id },
    line_items: [
      {
        quantity: people,
        price_data: {
          currency: 'thb',
          unit_amount: priceSatang,
          product_data: {
            name: workshop.title,
            description: `${workshop.house} · ${formatRoundStart(startsAt, locale)}`,
          },
        },
      },
    ],
    // Both tell us right away whether the payment worked, so seats never wait for days.
    allowed_payment_method_types: ['card', 'promptpay'],
    adaptive_pricing: { enabled: false },
    expires_at: getPaymentEnd(now),
    success_url: page,
    cancel_url: page,
  })
  if (!session.url) throw new Error('Stripe did not return a payment page')
  return { id: session.id, url: session.url }
}

/**
 * Ties the payment page to the booking and keeps the seats for as long as it is open.
 * Returns false if the booking is no longer the one the page was made for.
 */
async function saveSession(
  { id, people, priceSatang, roundId }: BookingDetail,
  userId: string,
  checkoutSessionId: string,
  now: Date,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    await lockPerson(tx, userId)
    const round = await lockRound(tx, roundId)
    // The hold may have just run out, so check that nobody else took the seats.
    if (!round || people > (await countSeatsLeft(tx, round, userId, now))) return false

    const saved = await tx
      .update(bookings)
      .set({ checkoutSessionId, heldUntil: new Date(getPaymentEnd(now) * 1000) })
      .where(
        and(
          eq(bookings.id, id),
          eq(bookings.status, 'held'),
          eq(bookings.people, people),
          eq(bookings.priceSatang, priceSatang),
          eq(bookings.roundId, roundId),
          isNull(bookings.checkoutSessionId),
        ),
      )
      .returning({ id: bookings.id })
    return saved.length === 1
  })
}
