import { and, eq, gt, ne } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookingGuests, bookings, user, workshopRounds, workshops } from '@/db/schema'
import { seatsTaken, takesSeats } from './seats'

const HOLD_MS = 15 * 60_000
const HOUR_MS = 60 * 60_000
const MAX_HOLDS_PER_HOUR = 3

type HoldRequest = { userId: string; roundId: string; people: number; now?: Date }

export type HoldResult =
  | { status: 'held'; bookingId: string }
  | { status: 'full'; seatsLeft: number }
  /** The round has started or does not exist. */
  | { status: 'closed' }
  | { status: 'tooMany' }

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

/** Keeps seats for one person while they fill in the details and pay. */
export async function holdSeats({
  userId,
  roundId,
  people,
  now = new Date(),
}: HoldRequest): Promise<HoldResult> {
  return db.transaction(async (tx) => {
    // Locked in this order everywhere: first the person, so their own requests run one at a
    // time, then the round, so nobody else can count its seats until this is saved.
    await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for('no key update')
    const round = await lockRound(tx, roundId)
    if (!round || round.startsAt <= now) return { status: 'closed' }

    const [taken] = await tx
      .select({ seats: seatsTaken })
      .from(bookings)
      .where(and(eq(bookings.roundId, roundId), takesSeats(now, userId)))
    const seatsLeft = Math.max(0, round.capacity - (taken?.seats ?? 0))
    if (people > seatsLeft) return { status: 'full', seatsLeft }

    const { priceSatang } = round
    const movedId = await moveHold(tx, { userId, roundId, people, priceSatang, now })
    if (movedId) return { status: 'held', bookingId: movedId }

    if (await hasTooManyHolds(tx, userId, now)) return { status: 'tooMany' }
    const bookingId = await startHold(tx, { userId, roundId, people, priceSatang, now })
    return { status: 'held', bookingId }
  })
}

async function lockRound(tx: Transaction, roundId: string) {
  const [round] = await tx
    .select({
      startsAt: workshopRounds.startsAt,
      capacity: workshopRounds.capacity,
      priceSatang: workshops.priceSatang,
    })
    .from(workshopRounds)
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .where(eq(workshopRounds.id, roundId))
    .for('no key update', { of: workshopRounds })
  return round
}

type Hold = Required<HoldRequest> & { priceSatang: number }

/**
 * Changes the round or size of a hold that is still running. It keeps its end time,
 * so switching back and forth can't stretch it.
 */
async function moveHold(
  tx: Transaction,
  { userId, roundId, people, priceSatang, now }: Hold,
): Promise<string | undefined> {
  const [moved] = await tx
    .update(bookings)
    .set({ roundId, people, priceSatang })
    .where(
      and(eq(bookings.userId, userId), eq(bookings.status, 'held'), gt(bookings.heldUntil, now)),
    )
    .returning({ id: bookings.id })
  if (!moved) return undefined

  await tx
    .delete(bookingGuests)
    .where(and(eq(bookingGuests.bookingId, moved.id), gt(bookingGuests.position, people)))
  return moved.id
}

/** Stops someone from holding the same seats again and again without paying. */
async function hasTooManyHolds(tx: Transaction, userId: string, now: Date) {
  const recent = await tx.$count(
    bookings,
    and(
      eq(bookings.userId, userId),
      ne(bookings.status, 'confirmed'),
      gt(bookings.createdAt, new Date(now.getTime() - HOUR_MS)),
    ),
  )
  return recent >= MAX_HOLDS_PER_HOUR
}

async function startHold(
  tx: Transaction,
  { userId, roundId, people, priceSatang, now }: Hold,
): Promise<string> {
  await releaseExpiredHold(tx, userId)

  const heldUntil = new Date(now.getTime() + HOLD_MS)
  const [created] = await tx
    .insert(bookings)
    .values({ userId, roundId, people, priceSatang, heldUntil, createdAt: now })
    .returning({ id: bookings.id })
  if (!created) throw new Error('The database did not return the new booking')
  return created.id
}

/** Also forgets who was coming, because those details are no longer needed. */
async function releaseExpiredHold(tx: Transaction, userId: string) {
  const [released] = await tx
    .update(bookings)
    .set({ status: 'released', noteToTeacher: null })
    .where(and(eq(bookings.userId, userId), eq(bookings.status, 'held')))
    .returning({ id: bookings.id })
  if (released) await tx.delete(bookingGuests).where(eq(bookingGuests.bookingId, released.id))
}
