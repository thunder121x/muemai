import { count, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, houses, reviews, user, workshopRounds, workshops } from '@/db/schema'
import type { Locale } from '@/i18n/routing'
import { RATINGS } from './tags'

const MAX_REVIEWS = 50

/** Every review of a house, whatever the teacher does with the check-in list afterwards. */
const inHouse = (houseId: string) => eq(workshops.houseId, houseId)

export async function getReviewSummary(houseId: string) {
  const ratingRows = db
    .select({ rating: reviews.rating, count: count() })
    .from(reviews)
    .innerJoin(bookings, eq(bookings.id, reviews.bookingId))
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .where(inHouse(houseId))
    .groupBy(reviews.rating)
  const tag = sql<(typeof reviews.$inferSelect)['tags'][number]>`unnest(${reviews.tags})`
  const tagRows = db
    .select({ tag, count: count() })
    .from(reviews)
    .innerJoin(bookings, eq(bookings.id, reviews.bookingId))
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .where(inHouse(houseId))
    .groupBy(tag)
    .orderBy(desc(count()), tag)

  const [byRating, tags] = await Promise.all([ratingRows, tagRows])
  const total = byRating.reduce((sum, row) => sum + row.count, 0)
  const stars = byRating.reduce((sum, row) => sum + row.rating * row.count, 0)
  return {
    count: total,
    average: total === 0 ? 0 : stars / total,
    ratings: RATINGS.map((rating) => ({
      rating,
      count: byRating.find((row) => row.rating === rating)?.count ?? 0,
    })),
    tags,
  }
}

export type ReviewSummary = Awaited<ReturnType<typeof getReviewSummary>>

/** Newest first. Of the writer, only the first name is public. */
export const getReviews = (houseId: string, limit = MAX_REVIEWS) =>
  db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      tags: reviews.tags,
      body: reviews.body,
      name: user.name,
      people: bookings.people,
      startsAt: workshopRounds.startsAt,
    })
    .from(reviews)
    .innerJoin(bookings, eq(bookings.id, reviews.bookingId))
    .innerJoin(user, eq(user.id, bookings.userId))
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .where(inHouse(houseId))
    .orderBy(desc(reviews.createdAt), desc(reviews.id))
    .limit(limit)

export type Review = Awaited<ReturnType<typeof getReviews>>[number]

/** For the page with all reviews, or null if there is no such house. */
export async function getHouseReviews(slug: string, locale: Locale) {
  const [house] = await db
    .select({ id: houses.id, name: locale === 'th' ? houses.nameTh : houses.nameEn })
    .from(houses)
    .where(eq(houses.slug, slug))
  if (!house) return null

  const [summary, latest] = await Promise.all([getReviewSummary(house.id), getReviews(house.id)])
  return { slug, name: house.name, summary, reviews: latest }
}

export type HouseReviews = NonNullable<Awaited<ReturnType<typeof getHouseReviews>>>
