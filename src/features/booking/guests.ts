import { and, eq, gt } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookingGuests, bookings } from '@/db/schema'
import type { GuestsValues } from './schemas'

const FIRST_GUEST_POSITION = 2

type SaveGuestsRequest = GuestsValues & { bookingId: string; userId: string; now?: Date }

export type SaveGuestsResult = 'saved' | 'expired' | 'invalid'

/** Saves who comes along. Only the person who booked can do it, and only while seats are held. */
export async function saveGuests({
  bookingId,
  userId,
  guests,
  note,
  now = new Date(),
}: SaveGuestsRequest): Promise<SaveGuestsResult> {
  return db.transaction(async (tx) => {
    const [booking] = await tx
      .select({ people: bookings.people })
      .from(bookings)
      .where(
        and(
          eq(bookings.id, bookingId),
          eq(bookings.userId, userId),
          eq(bookings.status, 'held'),
          gt(bookings.heldUntil, now),
        ),
      )
      .for('update')
    if (!booking) return 'expired'
    if (guests.length !== booking.people - 1) return 'invalid'

    await tx.delete(bookingGuests).where(eq(bookingGuests.bookingId, bookingId))
    if (guests.length > 0) {
      await tx.insert(bookingGuests).values(
        guests.map(({ name, phone }, index) => ({
          bookingId,
          position: index + FIRST_GUEST_POSITION,
          name,
          phone: phone || null,
        })),
      )
    }
    await tx
      .update(bookings)
      .set({ noteToTeacher: note || null })
      .where(eq(bookings.id, bookingId))
    return 'saved'
  })
}
