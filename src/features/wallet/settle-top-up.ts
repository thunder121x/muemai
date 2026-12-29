import { and, desc, eq, gt, isNotNull, notExists } from 'drizzle-orm'
import { db } from '@/db/client'
import { walletEntries, walletTopUps } from '@/db/schema'
import { describeError } from '@/lib/describe-error'
import { requireStripe, stripe } from '@/lib/stripe'

const DAY_MS = 24 * 60 * 60_000
const MAX_CHECKS = 5
const RETRY_DAYS = 30
/** Many are given up and never paid, so this keeps the daily job short. */
const MAX_RETRIES = 300

/** open: Stripe's page can still be paid. closed: it can't, and nothing was paid. */
export type TopUpOutcome = 'added' | 'open' | 'closed' | 'unknown'

/**
 * Adds the money once Stripe says it was paid. The webhook and the page after paying both call
 * this, possibly at the same time and more than once. The database keeps only one entry.
 */
export async function settleTopUp(topUpId: string): Promise<TopUpOutcome> {
  const [topUp] = await db.select().from(walletTopUps).where(eq(walletTopUps.id, topUpId))
  if (!topUp?.checkoutSessionId) return 'unknown'
  if (await db.$count(walletEntries, eq(walletEntries.topUpId, topUpId))) return 'added'

  const session = await requireStripe().checkout.sessions.retrieve(topUp.checkoutSessionId)
  if (session.payment_status !== 'paid') return session.status === 'open' ? 'open' : 'closed'
  if (session.amount_total !== topUp.amountSatang || session.currency !== 'thb') {
    throw new Error(`Top-up ${topUpId} was paid with another amount`)
  }

  await db
    .insert(walletEntries)
    .values({
      userId: topUp.userId,
      kind: 'topUp',
      amountSatang: topUp.amountSatang,
      topUpId,
    })
    .onConflictDoNothing({ target: walletEntries.topUpId })
  return 'added'
}

/** Top-ups without money, newest first, because that is the one they are waiting for. */
const findUnfinished = (since: Date, userId?: string) =>
  db
    .select({ id: walletTopUps.id })
    .from(walletTopUps)
    .where(
      and(
        userId ? eq(walletTopUps.userId, userId) : undefined,
        isNotNull(walletTopUps.checkoutSessionId),
        gt(walletTopUps.createdAt, since),
        notExists(
          db
            .select({ id: walletEntries.id })
            .from(walletEntries)
            .where(eq(walletEntries.topUpId, walletTopUps.id)),
        ),
      ),
    )
    .orderBy(desc(walletTopUps.createdAt))

/** Returns false if it could not be checked. */
async function trySettle(id: string): Promise<boolean> {
  try {
    await settleTopUp(id)
    return true
  } catch (error) {
    // The balance is still right without it, and this can be tried again.
    console.error('Could not check a top-up', describeError(error))
    return false
  }
}

/** Finds money that was paid, but that Stripe's webhook has not told us about. */
export async function settleOwnTopUps(userId: string, now = new Date()): Promise<void> {
  if (!stripe) return
  const recent = await findUnfinished(new Date(now.getTime() - DAY_MS), userId).limit(MAX_CHECKS)
  await Promise.all(recent.map(({ id }) => trySettle(id)))
}

/** The same for everyone and further back. Returns how many could not be checked. */
export async function settleAllTopUps(now = new Date()): Promise<{ failed: number }> {
  let failed = 0
  const since = new Date(now.getTime() - RETRY_DAYS * DAY_MS)
  for (const { id } of await findUnfinished(since).limit(MAX_RETRIES)) {
    if (!(await trySettle(id))) failed += 1
  }
  return { failed }
}
