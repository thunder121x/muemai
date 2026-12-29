import { and, eq, inArray, isNull } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db/client'
import { bookings, houses, reviews, workshopRounds, workshops } from '@/db/schema'
import { MAX_REPLY } from './tags'

export const replySchema = z.object({
  reviewId: z.uuid(),
  body: z.string().trim().min(1).max(MAX_REPLY),
})

type Reply = z.output<typeof replySchema> & { userId: string; now?: Date }

/** Answers a review of the teacher's own house, once. closed: not theirs, or already answered. */
export async function replyToReview({
  reviewId,
  userId,
  body,
  now = new Date(),
}: Reply): Promise<'saved' | 'closed'> {
  const ownBookings = db
    .select({ id: bookings.id })
    .from(bookings)
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .where(eq(houses.ownerId, userId))
  const saved = await db
    .update(reviews)
    .set({ reply: body, repliedAt: now })
    .where(
      and(
        eq(reviews.id, reviewId),
        isNull(reviews.repliedAt),
        inArray(reviews.bookingId, ownBookings),
      ),
    )
    .returning({ id: reviews.id })
  return saved.length === 1 ? 'saved' : 'closed'
}
