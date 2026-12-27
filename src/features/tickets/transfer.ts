import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, inArray, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookingGuests, bookings, workshopRounds } from '@/db/schema'
import { getBooking } from '@/features/booking/queries'
import { isRoundOn, lockPerson } from '@/features/booking/seats'
import type { Locale } from '@/i18n/routing'

const TOKEN_BYTES = 32

type OwnTicket = { bookingId: string; userId: string; now?: Date }

/** Only the hash is saved, so someone who sees the database can't take over tickets. */
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

/** Rounds that have not started. A ticket can change hands until then. */
const openRounds = (now: Date) =>
  db
    .select({ id: workshopRounds.id })
    .from(workshopRounds)
    .where(and(isRoundOn, gt(workshopRounds.startsAt, now)))

/** Makes the secret part of a link that hands over a ticket. Any earlier link stops working. */
export async function createTransfer({
  bookingId,
  userId,
  now = new Date(),
}: OwnTicket): Promise<string | undefined> {
  const token = randomBytes(TOKEN_BYTES).toString('base64url')
  const saved = await db
    .update(bookings)
    .set({ transferTokenHash: hashToken(token) })
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.userId, userId),
        eq(bookings.status, 'confirmed'),
        inArray(bookings.roundId, openRounds(now)),
      ),
    )
    .returning({ id: bookings.id })
  return saved.length === 1 ? token : undefined
}

/** Returns false if the ticket is no longer theirs, for example because a friend just took it. */
export async function revokeTransfer({ bookingId, userId }: OwnTicket): Promise<boolean> {
  const saved = await db
    .update(bookings)
    .set({ transferTokenHash: null })
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.userId, userId),
        eq(bookings.status, 'confirmed'),
      ),
    )
    .returning({ id: bookings.id })
  return saved.length === 1
}

const isWaitingFor = (token: string, now: Date) =>
  and(
    eq(bookings.transferTokenHash, hashToken(token)),
    eq(bookings.status, 'confirmed'),
    inArray(bookings.roundId, openRounds(now)),
  )

async function findOwner(token: string, now: Date) {
  const [found] = await db
    .select({ bookingId: bookings.id, ownerId: bookings.userId })
    .from(bookings)
    .where(isWaitingFor(token, now))
  return found
}

/** What a friend sees before accepting: the class and a first name, no contact details. */
export async function getTransfer(token: string, locale: Locale, now = new Date()) {
  const found = await findOwner(token, now)
  const booking = found && (await getBooking(found.bookingId, found.ownerId, locale, now))
  if (!booking) return null

  const { people, startsAt, workshop, booker } = booking
  return { ownerId: found.ownerId, senderName: booker.name, people, startsAt, workshop }
}

export type Transfer = NonNullable<Awaited<ReturnType<typeof getTransfer>>>

type AcceptResult =
  | { status: 'accepted'; bookingId: string }
  /** Used, withdrawn, replaced, cancelled, or the class has started. */
  | { status: 'invalid' }
  | { status: 'own' }

/** Gives the ticket to the person who opened the link. */
export async function acceptTransfer({
  token,
  userId,
  now = new Date(),
}: {
  token: string
  userId: string
  now?: Date
}): Promise<AcceptResult> {
  const found = await findOwner(token, now)
  if (!found) return { status: 'invalid' }
  if (found.ownerId === userId) return { status: 'own' }

  return db.transaction(async (tx) => {
    // The same lock as cancelling, so a ticket can't be cancelled and handed over at once.
    await lockPerson(tx, found.ownerId)
    const [accepted] = await tx
      .update(bookings)
      .set({
        userId,
        paidByUserId: sql`coalesce(${bookings.paidByUserId}, ${bookings.userId})`,
        transferTokenHash: null,
        // It was about the person who no longer comes.
        noteToTeacher: null,
        checkedInAt: null,
      })
      .where(and(isWaitingFor(token, now), eq(bookings.userId, found.ownerId)))
      .returning({ bookingId: bookings.id })
    if (!accepted) return { status: 'invalid' }

    await tx
      .update(bookingGuests)
      .set({ checkedInAt: null })
      .where(eq(bookingGuests.bookingId, accepted.bookingId))
    return { status: 'accepted', ...accepted }
  })
}
