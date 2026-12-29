import { and, eq, gt } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db/client'
import { bookings, walletTopUps } from '@/db/schema'
import { bookingIdSchema } from '@/features/booking/schemas'
import { countSeatsLeft, lockPerson, lockRound, type Transaction } from '@/features/booking/seats'
import { createCheckoutSession, getKeptUntil } from '@/features/payment/checkout-session'
import type { Locale } from '@/i18n/routing'
import { stripe } from '@/lib/stripe'
import { TOP_UP_AMOUNTS } from './amounts'

const HOUR_MS = 60 * 60_000
const MAX_TOP_UPS_PER_HOUR = 10

export const topUpSchema = z.object({
  amountSatang: z.literal(TOP_UP_AMOUNTS),
  bookingId: bookingIdSchema.optional(),
})

type TopUpRequest = z.output<typeof topUpSchema> & {
  userId: string
  email: string
  locale: Locale
  /** What Stripe's page calls it, in the visitor's language. */
  itemName: string
  now?: Date
}

export type StartTopUpResult =
  | { status: 'pay'; url: string }
  /** The seats they wanted to pay for are gone. */
  | { status: 'expired' }
  | { status: 'tooMany' }
  /** The Stripe keys are not set. */
  | { status: 'unavailable' }

/** Opens a payment page that adds money to the wallet. */
export async function startTopUp(request: TopUpRequest): Promise<StartTopUpResult> {
  if (!stripe) return { status: 'unavailable' }
  const { bookingId, email, locale, itemName, amountSatang } = request

  const saved = await saveTopUp(request)
  if (typeof saved === 'string') return { status: saved }

  const session = await createCheckoutSession({
    locale,
    email,
    metadata: { topUpId: saved.id },
    item: { name: itemName, satang: amountSatang, quantity: 1 },
    successPath: `/account/wallet/top-up/${saved.id}`,
    cancelPath: bookingId ? `/checkout/${bookingId}?pay=wallet` : '/account/wallet',
    now: request.now ?? new Date(),
  })
  // Saved before anyone sees the page, because only a known page can add money.
  await db
    .update(walletTopUps)
    .set({ checkoutSessionId: session.id })
    .where(eq(walletTopUps.id, saved.id))
  return { status: 'pay', url: session.url }
}

type NewTopUp = Pick<TopUpRequest, 'userId' | 'amountSatang' | 'bookingId' | 'now'>

async function saveTopUp({ userId, amountSatang, bookingId, now: givenNow }: NewTopUp) {
  return db.transaction(async (tx) => {
    await lockPerson(tx, userId)
    const now = givenNow ?? new Date()
    const isRecent = and(
      eq(walletTopUps.userId, userId),
      gt(walletTopUps.createdAt, new Date(now.getTime() - HOUR_MS)),
    )
    if ((await tx.$count(walletTopUps, isRecent)) >= MAX_TOP_UPS_PER_HOUR) return 'tooMany'
    if (bookingId && !(await keepSeats(tx, bookingId, userId, givenNow))) return 'expired'

    const [topUp] = await tx
      .insert(walletTopUps)
      .values({ userId, amountSatang, bookingId, createdAt: now })
      .returning({ id: walletTopUps.id })
    if (!topUp) throw new Error('The database did not return the new top-up')
    return topUp
  })
}

/** Keeps the seats while the money is added, as for a payment. Returns false if they are gone. */
async function keepSeats(tx: Transaction, bookingId: string, userId: string, givenNow?: Date) {
  const [booking] = await tx
    .select()
    .from(bookings)
    .where(
      and(eq(bookings.id, bookingId), eq(bookings.userId, userId), eq(bookings.status, 'held')),
    )
  if (!booking) return false

  const round = await lockRound(tx, booking.roundId)
  // Only now, because the hold may have run out while waiting for the lock.
  const now = givenNow ?? new Date()
  if (!round || round.startsAt <= now || booking.heldUntil <= now) return false
  if (booking.people > (await countSeatsLeft(tx, round, userId, now))) return false

  await tx
    .update(bookings)
    .set({ heldUntil: getKeptUntil(booking, now) })
    .where(eq(bookings.id, bookingId))
  return true
}
