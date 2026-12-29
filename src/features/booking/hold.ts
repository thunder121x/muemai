import { and, eq, exists, gt, inArray, isNotNull, or } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookingGuests, bookings, walletTopUps } from '@/db/schema'
import { getBookingCutoff } from './cutoff'
import { countSeatsLeft, lockPerson, lockRound, type Transaction } from './seats'

export const HOLD_MS = 15 * 60_000
const HOUR_MS = 60 * 60_000
const DAY_MS = 24 * HOUR_MS
const MAX_HOLDS_PER_HOUR = 3
/** Opening a payment page keeps seats longer, so it needs its own limit. */
const MAX_UNPAID_PAYMENTS_PER_DAY = 5

type HoldRequest = { userId: string; roundId: string; people: number; now?: Date }

type Held = {
  status: 'held'
  bookingId: string
  /** The payment page of the booking this one replaced. It must be closed. */
  replacedSessionId?: string
}

export type HoldResult =
  | Held
  | { status: 'full'; seatsLeft: number }
  /** The round starts too soon or does not exist. */
  | { status: 'closed' }
  | { status: 'tooMany' }

/** Keeps seats for one person while they fill in the details and pay. */
export async function holdSeats({
  userId,
  roundId,
  people,
  now = new Date(),
}: HoldRequest): Promise<HoldResult> {
  return db.transaction(async (tx) => {
    await lockPerson(tx, userId)
    const round = await lockRound(tx, roundId)
    if (!round || round.startsAt <= getBookingCutoff(now)) return { status: 'closed' }

    const seatsLeft = await countSeatsLeft(tx, round, userId, now)
    if (people > seatsLeft) return { status: 'full', seatsLeft }

    const hold = { userId, roundId, people, priceSatang: round.priceSatang, now }
    const keptId = await keepHold(tx, hold)
    if (keptId) return { status: 'held', bookingId: keptId }

    if (await hasTooManyHolds(tx, userId, now)) return { status: 'tooMany' }
    return startHold(tx, hold)
  })
}

type Hold = Required<HoldRequest> & { priceSatang: number }

/**
 * Keeps using a hold that is still running, moved to the new round and size if needed.
 * Its end time stays, so switching back and forth can't stretch it. Returns nothing when
 * a new hold is needed: once someone is paying, what they pay for can't change.
 */
async function keepHold(tx: Transaction, hold: Hold): Promise<string | undefined> {
  const [current] = await tx
    .select()
    .from(bookings)
    .where(
      and(
        eq(bookings.userId, hold.userId),
        eq(bookings.status, 'held'),
        gt(bookings.heldUntil, hold.now),
      ),
    )
  if (!current) return undefined

  if (current.checkoutSessionId) {
    const isSame = current.roundId === hold.roundId && current.people === hold.people
    return isSame ? current.id : undefined
  }

  const { roundId, people, priceSatang } = hold
  await tx.update(bookings).set({ roundId, people, priceSatang }).where(eq(bookings.id, current.id))
  await tx
    .delete(bookingGuests)
    .where(and(eq(bookingGuests.bookingId, current.id), gt(bookingGuests.position, people)))
  return current.id
}

/** Stops someone from holding the same seats again and again without paying. */
async function hasTooManyHolds(tx: Transaction, userId: string, now: Date) {
  const unpaidSince = (ms: number) =>
    and(
      eq(bookings.userId, userId),
      inArray(bookings.status, ['held', 'released']),
      gt(bookings.createdAt, new Date(now.getTime() - ms)),
    )
  const holds = await tx.$count(bookings, unpaidSince(HOUR_MS))
  if (holds >= MAX_HOLDS_PER_HOUR) return true

  const topUpFor = tx
    .select({ id: walletTopUps.id })
    .from(walletTopUps)
    .where(eq(walletTopUps.bookingId, bookings.id))
  const payments = await tx.$count(
    bookings,
    // Adding money to the wallet for a booking keeps its seats just as long.
    and(unpaidSince(DAY_MS), or(isNotNull(bookings.checkoutSessionId), exists(topUpFor))),
  )
  return payments >= MAX_UNPAID_PAYMENTS_PER_DAY
}

async function startHold(
  tx: Transaction,
  { userId, roundId, people, priceSatang, now }: Hold,
): Promise<Held> {
  const [old] = await tx
    .select({ id: bookings.id, checkoutSessionId: bookings.checkoutSessionId })
    .from(bookings)
    .where(and(eq(bookings.userId, userId), eq(bookings.status, 'held')))
  if (old) await releaseBooking(tx, old.id)

  const heldUntil = new Date(now.getTime() + HOLD_MS)
  const [created] = await tx
    .insert(bookings)
    .values({ userId, roundId, people, priceSatang, heldUntil, createdAt: now })
    .returning({ id: bookings.id })
  if (!created) throw new Error('The database did not return the new booking')

  const replacedSessionId = old?.checkoutSessionId ?? undefined
  return { status: 'held', bookingId: created.id, ...(replacedSessionId && { replacedSessionId }) }
}

/** Gives up the seats, and forgets who was coming because that is no longer needed. */
export async function releaseBooking(
  tx: Transaction,
  id: string,
  status: 'released' | 'cancelled' = 'released',
) {
  await tx.update(bookings).set({ status, noteToTeacher: null }).where(eq(bookings.id, id))
  await tx.delete(bookingGuests).where(eq(bookingGuests.bookingId, id))
}
