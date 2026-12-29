import { and, asc, count, desc, eq, inArray, isNull, sql, type SQL } from 'drizzle-orm'
import { db } from '@/db/client'
import {
  bookings,
  houses,
  reviewPhotos,
  reviews,
  user,
  workshopRounds,
  workshops,
} from '@/db/schema'
import { getPhotoPath } from '@/features/photos/photo-path'
import type { Locale } from '@/i18n/routing'
import { RATINGS } from './tags'

const MAX_REVIEWS = 50
const MAX_WAITING = 20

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
  listReviews(inHouse(houseId), limit)

export type Review = Awaited<ReturnType<typeof getReviews>>[number]

/** Reviews the teacher has not answered yet, oldest first, so a new one never pushes one out. */
export async function getWaitingReviews(houseId: string) {
  const isWaiting = and(inHouse(houseId), isNull(reviews.repliedAt))
  const [waiting, total] = await Promise.all([
    listReviews(isWaiting, MAX_WAITING, asc),
    countWaitingReviews(houseId),
  ])
  return { reviews: waiting, total }
}

export async function countWaitingReviews(houseId: string) {
  const [waiting] = await db
    .select({ count: count() })
    .from(reviews)
    .innerJoin(bookings, eq(bookings.id, reviews.bookingId))
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .where(and(inHouse(houseId), isNull(reviews.repliedAt)))
  return waiting?.count ?? 0
}

async function listReviews(where: SQL | undefined, limit: number, order = desc) {
  const found = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      tags: reviews.tags,
      body: reviews.body,
      reply: reviews.reply,
      name: user.name,
      people: bookings.people,
      startsAt: workshopRounds.startsAt,
    })
    .from(reviews)
    .innerJoin(bookings, eq(bookings.id, reviews.bookingId))
    .innerJoin(user, eq(user.id, bookings.userId))
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .where(where)
    .orderBy(order(reviews.createdAt), order(reviews.id))
    .limit(limit)
  const ids = found.map(({ id }) => id)
  const added = await db
    .select({
      reviewId: reviewPhotos.reviewId,
      photoId: reviewPhotos.photoId,
      alt: reviewPhotos.alt,
    })
    .from(reviewPhotos)
    .where(inArray(reviewPhotos.reviewId, ids))
    .orderBy(asc(reviewPhotos.position))
  return found.map((review) => ({
    ...review,
    photos: added
      .filter(({ reviewId }) => reviewId === review.id)
      .map(({ photoId, alt }) => ({ path: getPhotoPath(photoId), alt })),
  }))
}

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
