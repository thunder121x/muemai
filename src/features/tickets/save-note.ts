import { and, eq, exists, gt } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db/client'
import { bookings, workshopRounds } from '@/db/schema'
import { bookingIdSchema, noteSchema } from '@/features/booking/schemas'
import { isRoundOn } from '@/features/booking/seats'

export const saveNoteSchema = z.object({ bookingId: bookingIdSchema, note: noteSchema })

type SaveNote = z.output<typeof saveNoteSchema> & { userId: string; now?: Date }

/** What the person who holds the ticket tells the teacher, until the class starts. */
export async function saveNote({
  bookingId,
  userId,
  note,
  now = new Date(),
}: SaveNote): Promise<'saved' | 'closed'> {
  const comingRound = db
    .select({ id: workshopRounds.id })
    .from(workshopRounds)
    .where(
      and(eq(workshopRounds.id, bookings.roundId), isRoundOn, gt(workshopRounds.startsAt, now)),
    )
  const saved = await db
    .update(bookings)
    .set({ noteToTeacher: note || null })
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.userId, userId),
        eq(bookings.status, 'confirmed'),
        exists(comingRound),
      ),
    )
    .returning({ id: bookings.id })
  return saved.length === 1 ? 'saved' : 'closed'
}
