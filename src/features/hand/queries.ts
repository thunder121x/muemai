import { and, asc, desc, eq, gt, isNotNull, isNull, not, or, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, houses, reviews, user, workshopRounds, workshops } from '@/db/schema'
import { isRoundOn } from '@/features/booking/seats'
import { searchWorkshops } from '@/features/search/queries'
import { colorGivenAt, isBookingOver, isColorGiven } from '@/features/teach/class-over'
import { getOldestEnd } from '@/features/teach/check-in-window'
import type { Craft } from '@/features/workshops/crafts'
import type { Locale } from '@/i18n/routing'
import { HAND_CRAFTS } from './fingers'

const MAX_UPCOMING = 4
const MAX_PAST = 8

/** A stain shows once the teacher gave out the color and has said this person was there. */
const appearedAt = sql<Date>`greatest(${bookings.checkedInAt}, ${colorGivenAt})`.mapWith(
  workshopRounds.endsAt,
)

const isPaidBy = (userId: string) =>
  and(eq(bookings.userId, userId), eq(bookings.status, 'confirmed'), isRoundOn)
const isAttended = isNotNull(bookings.checkedInAt)
const canReview = (userId: string, now: Date) =>
  sql<boolean>`${bookings.checkedInAt} is not null and ${isColorGiven(now)} and ${reviews.id} is null and ${houses.ownerId} is distinct from ${userId}`

/** Everything on "My hand": the stains, the classes behind them, and what to try next. */
export async function getHand(userId: string, locale: Locale, now = new Date()) {
  const [stains, booked, classes] = await Promise.all([
    getStains(userId, locale, now),
    getBooked(userId, now),
    getClasses(userId, locale, now),
  ])

  const parts = HAND_CRAFTS.map((craft) => ({
    craft,
    stain: stains.find((stain) => stain.craft === craft) ?? null,
    booking: booked.find((booking) => booking.craft === craft) ?? null,
  }))
  const untried = parts.filter(({ stain, booking }) => !stain && !booking)
  const suggestions = await Promise.all(
    untried.map(async ({ craft }) => {
      const [soonest] = await searchWorkshops({ craft }, locale, { now, userId })
      return { craft, nextAt: soonest?.startsAt ?? null }
    }),
  )

  return { parts, classes, suggestions: suggestions.toSorted(bySoonest) }
}

export type Hand = Awaited<ReturnType<typeof getHand>>
export type HandPart = Hand['parts'][number]
export type HandClass = Hand['classes'][number]
export type Suggestion = { craft: Craft; nextAt: Date | null }

function bySoonest(a: Suggestion, b: Suggestion) {
  if (a.nextAt && b.nextAt) return a.nextAt.getTime() - b.nextAt.getTime()
  return Number(!a.nextAt) - Number(!b.nextAt)
}

/** The first class of each craft this person went to. */
export async function getStains(userId: string, locale: Locale, now: Date) {
  const [stains, [viewer]] = await Promise.all([
    db
      .selectDistinctOn([workshops.craft], {
        craft: workshops.craft,
        bookingId: bookings.id,
        slug: workshops.slug,
        title: locale === 'th' ? workshops.titleTh : workshops.titleEn,
        canReview: canReview(userId, now),
        appearedAt,
      })
      .from(bookings)
      .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
      .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
      .innerJoin(houses, eq(houses.id, workshops.houseId))
      .leftJoin(reviews, eq(reviews.bookingId, bookings.id))
      .where(and(isPaidBy(userId), isAttended, isColorGiven(now)))
      .orderBy(workshops.craft, appearedAt),
    db.select({ handSeenAt: user.handSeenAt }).from(user).where(eq(user.id, userId)),
  ])

  const seenAt = viewer?.handSeenAt
  return stains.map((stain) => ({ ...stain, isNew: !seenAt || stain.appearedAt > seenAt }))
}

/**
 * One paid class of each craft that is still to come, or that just ended while its stain can
 * still appear. Its craft should not be suggested as something new.
 */
function getBooked(userId: string, now: Date) {
  return db
    .selectDistinctOn([workshops.craft], { craft: workshops.craft, id: bookings.id })
    .from(bookings)
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .where(
      and(
        isPaidBy(userId),
        or(
          not(isColorGiven(now)!),
          and(isNull(bookings.checkedInAt), gt(workshopRounds.endsAt, getOldestEnd(now))),
        ),
      ),
    )
    .orderBy(workshops.craft, desc(workshopRounds.startsAt))
}

/** Classes to come, soonest first, then the ones this person went to, latest first. */
async function getClasses(userId: string, locale: Locale, now: Date) {
  const isThai = locale === 'th'
  const selectClasses = () =>
    db
      .select({
        id: bookings.id,
        startsAt: workshopRounds.startsAt,
        craft: workshops.craft,
        slug: workshops.slug,
        title: isThai ? workshops.titleTh : workshops.titleEn,
        house: isThai ? houses.nameTh : houses.nameEn,
        hasColor: sql<boolean>`${isAttended} and ${isColorGiven(now)}`,
        canReview: canReview(userId, now),
      })
      .from(bookings)
      .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
      .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
      .innerJoin(houses, eq(houses.id, workshops.houseId))
      .leftJoin(reviews, eq(reviews.bookingId, bookings.id))

  const [upcoming, past] = await Promise.all([
    selectClasses()
      .where(and(isPaidBy(userId), not(isBookingOver(now)!)))
      .orderBy(asc(workshopRounds.startsAt))
      .limit(MAX_UPCOMING),
    selectClasses()
      .where(and(isPaidBy(userId), isAttended, isBookingOver(now)))
      .orderBy(desc(workshopRounds.startsAt))
      .limit(MAX_PAST),
  ])
  return [
    ...upcoming.map((item) => ({ ...item, isUpcoming: true })),
    ...past.map((item) => ({ ...item, isUpcoming: false })),
  ]
}

/** Stains that appeared up to this moment are no longer new. It never moves back. */
export async function setHandSeen(userId: string, until: Date) {
  await db
    .update(user)
    .set({
      handSeenAt: sql`greatest(${user.handSeenAt}, ${until.toISOString()}::timestamptz)`,
    })
    .where(eq(user.id, userId))
}
