import { and, eq, gt, sql } from 'drizzle-orm'
import { cache } from 'react'
import { db } from '@/db/client'
import { bookings, walletTopUps } from '@/db/schema'
import { describeError } from '@/lib/describe-error'
import { settleTopUp, type TopUpOutcome } from './settle-top-up'

/**
 * One top-up of this person, as it is now. They may be back before Stripe's webhook arrives, so
 * this asks Stripe too. Cached because the page and its title both need it.
 */
export const loadTopUp = cache(async (id: string, userId: string) => {
  const [topUp] = await db
    .select({ id: walletTopUps.id, heldBookingId: bookings.id })
    .from(walletTopUps)
    .leftJoin(
      bookings,
      and(
        eq(bookings.id, walletTopUps.bookingId),
        eq(bookings.status, 'held'),
        gt(bookings.heldUntil, sql`now()`),
      ),
    )
    .where(and(eq(walletTopUps.id, id), eq(walletTopUps.userId, userId)))
  if (!topUp) return null

  const outcome = await settleTopUp(id).catch((error: unknown): TopUpOutcome => {
    // The webhook tries again. Until then nobody can say that it failed.
    console.error('Could not check a top-up', describeError(error))
    return 'open'
  })
  if (outcome === 'unknown') return null
  return { id, state: outcome, bookingId: topUp.heldBookingId ?? undefined }
})
