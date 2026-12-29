import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings } from '@/db/schema'
import { countSeatsLeft, lockPerson, lockRound, type Transaction } from '@/features/booking/seats'
import { cancelPayment } from '@/features/payment/cancel-payment'
import { settlePayment } from '@/features/payment/settle-payment'
import { addPayment, getBalance } from './entries'

/**
 * short: there is not enough money in the wallet.
 * expired: the seats are gone.
 * changed: a card payment was started at the same moment. Trying again works.
 */
export type WalletPaymentResult = 'paid' | 'short' | 'expired' | 'changed'

type WalletPayment = { bookingId: string; userId: string; now?: Date }

/** Pays for held seats with money from the wallet, and confirms the booking in one step. */
export async function payFromWallet({
  bookingId,
  userId,
  now,
}: WalletPayment): Promise<WalletPaymentResult> {
  const [found] = await db
    .select({
      status: bookings.status,
      sessionId: bookings.checkoutSessionId,
      amountSatang: sql<number>`${bookings.priceSatang} * ${bookings.people}`,
    })
    .from(bookings)
    .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
  if (found?.status === 'confirmed') return 'paid'
  if (found?.status !== 'held') return 'expired'

  const { sessionId, amountSatang } = found
  if (sessionId) {
    // Then they still need the card page.
    if ((await getBalance(userId)) < amountSatang) return 'short'
    // An open card page is closed first, so nobody pays twice.
    await cancelPayment(sessionId)
    const outcome = await settlePayment(sessionId, now)
    if (outcome === 'confirmed') return 'paid'
    if (outcome !== 'unpaid') return 'expired'
  }
  return db.transaction((tx) => confirm(tx, { bookingId, userId, now, sessionId }))
}

type Confirmation = WalletPayment & { sessionId: string | null }

async function confirm(
  tx: Transaction,
  { bookingId, userId, now: givenNow, sessionId }: Confirmation,
): Promise<WalletPaymentResult> {
  await lockPerson(tx, userId)
  const [booking] = await tx
    .select()
    .from(bookings)
    .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
  if (booking?.status === 'confirmed') return 'paid'
  if (booking?.status !== 'held') return 'expired'
  if (booking.checkoutSessionId !== sessionId) return 'changed'

  // The teacher may have cancelled the class in the meantime.
  const round = await lockRound(tx, booking.roundId)
  // Only now, because the hold may have run out while waiting for Stripe and the locks.
  const now = givenNow ?? new Date()
  if (!round || round.startsAt <= now || booking.heldUntil <= now) return 'expired'
  if (booking.people > (await countSeatsLeft(tx, round, userId, now))) return 'expired'

  const amountSatang = booking.priceSatang * booking.people
  if ((await getBalance(userId, tx)) < amountSatang) return 'short'

  await addPayment(tx, { userId, bookingId, amountSatang, now })
  await tx
    .update(bookings)
    // Without its card page, a card payment that still arrives is sent back.
    .set({ status: 'confirmed', paidAt: now, isPaidFromWallet: true, checkoutSessionId: null })
    .where(eq(bookings.id, bookingId))
  return 'paid'
}
