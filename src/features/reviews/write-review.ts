import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db/client'
import { bookings, houses, reviews, workshopRounds, workshops } from '@/db/schema'
import { bookingIdSchema } from '@/features/booking/schemas'
import { isColorGiven } from '@/features/teach/class-over'
import type { Locale } from '@/i18n/routing'
import { MAX_BODY, MAX_RATING, REVIEW_TAGS } from './tags'

export const reviewSchema = z.object({
  bookingId: bookingIdSchema,
  rating: z.number().int().min(1).max(MAX_RATING),
  tags: z.array(z.enum(REVIEW_TAGS)).transform((tags) => [...new Set(tags)]),
  body: z.string().trim().max(MAX_BODY),
})

type OwnBooking = { bookingId: string; userId: string; now?: Date }

/**
 * The class someone may review: its color was given out, the teacher checked them in, there is no review
 * yet, and it is not their own house. Null in every other case.
 */
export async function getReviewable(
  { bookingId, userId, now = new Date() }: OwnBooking,
  locale: Locale,
) {
  const [found] = await db
    .select({
      bookingId: bookings.id,
      title: locale === 'th' ? workshops.titleTh : workshops.titleEn,
      craft: workshops.craft,
      houseSlug: houses.slug,
    })
    .from(bookings)
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .leftJoin(reviews, eq(reviews.bookingId, bookings.id))
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.userId, userId),
        eq(bookings.status, 'confirmed'),
        isNotNull(bookings.checkedInAt),
        isColorGiven(now),
        isNull(reviews.id),
        sql`${houses.ownerId} is distinct from ${userId}`,
      ),
    )
  return found ?? null
}

export type Reviewable = NonNullable<Awaited<ReturnType<typeof getReviewable>>>

type NewReview = z.output<typeof reviewSchema> & OwnBooking

/** closed: they can't review this class, or they already did. */
export async function writeReview({
  bookingId,
  userId,
  now,
  ...review
}: NewReview): Promise<'saved' | 'closed'> {
  if (!(await getReviewable({ bookingId, userId, now }, 'en'))) return 'closed'

  const saved = await db
    .insert(reviews)
    .values({ bookingId, ...review })
    // Two quick presses: the first one counts.
    .onConflictDoNothing({ target: reviews.bookingId })
    .returning({ id: reviews.id })
  return saved.length === 1 ? 'saved' : 'closed'
}
