import { and, asc, desc, eq, gt, inArray, ne, not, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, houses, reviews, workshopRounds, workshops } from '@/db/schema'
import { isBookingOver, isColorGiven } from '@/features/teach/class-over'
import type { Locale } from '@/i18n/routing'

const MAX_TICKETS = 50

/** Both are set to the same moment. Someone who had already cancelled has an earlier one. */
const isCancelledByHouse = sql`${workshopRounds.cancelledAt} is not null and ${bookings.cancelledAt} = ${workshopRounds.cancelledAt}`

/**
 * Paid classes: the ones to come, soonest first, the ones that are over, latest first,
 * the ones to come that this person paid for but sent to a friend, who may have cancelled,
 * and the ones to come that the teacher cancelled.
 */
export async function getTickets(userId: string, locale: Locale, now = new Date()) {
  const isThai = locale === 'th'
  const selectTickets = () =>
    db
      .select({
        id: bookings.id,
        people: bookings.people,
        status: bookings.status,
        refundSatang: bookings.refundSatang,
        /** The teacher cancelled the class, rather than the person who booked. */
        isClassCancelled: sql<boolean>`${isCancelledByHouse}`,
        cancelReason: workshopRounds.cancelReason,
        /** Sent by a friend, so any refund goes to them. */
        isPaidByOther: sql<boolean>`${bookings.paidByUserId} is not null and ${bookings.paidByUserId} <> ${userId}`,
        /** The teacher checked them in, and they have not written one yet. */
        canReview: sql<boolean>`${bookings.checkedInAt} is not null and ${isColorGiven(now)} and ${reviews.id} is null and ${houses.ownerId} is distinct from ${userId}`,
        startsAt: workshopRounds.startsAt,
        workshop: {
          slug: workshops.slug,
          craft: workshops.craft,
          title: isThai ? workshops.titleTh : workshops.titleEn,
          imagePath: workshops.imagePath,
          imageAlt: isThai ? workshops.imageAltTh : workshops.imageAltEn,
          house: isThai ? houses.nameTh : houses.nameEn,
          district: isThai ? houses.districtTh : houses.districtEn,
          province: isThai ? houses.provinceTh : houses.provinceEn,
        },
      })
      .from(bookings)
      .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
      .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
      .innerJoin(houses, eq(houses.id, workshops.houseId))
      .leftJoin(reviews, eq(reviews.bookingId, bookings.id))
  const isMine = and(eq(bookings.userId, userId), eq(bookings.status, 'confirmed'))

  const isSent = and(
    eq(bookings.paidByUserId, userId),
    ne(bookings.userId, userId),
    inArray(bookings.status, ['confirmed', 'cancelled']),
  )

  const [upcoming, past, sent, cancelled] = await Promise.all([
    selectTickets()
      .where(and(isMine, not(isBookingOver(now)!)))
      .orderBy(asc(workshopRounds.startsAt))
      .limit(MAX_TICKETS),
    selectTickets()
      .where(and(isMine, isBookingOver(now)))
      .orderBy(desc(workshopRounds.startsAt))
      .limit(MAX_TICKETS),
    selectTickets()
      .where(and(isSent, gt(workshopRounds.endsAt, now)))
      .orderBy(asc(workshopRounds.startsAt))
      .limit(MAX_TICKETS),
    selectTickets()
      .where(
        and(
          eq(bookings.userId, userId),
          eq(bookings.status, 'cancelled'),
          isCancelledByHouse,
          gt(workshopRounds.endsAt, now),
        ),
      )
      .orderBy(asc(workshopRounds.startsAt))
      .limit(MAX_TICKETS),
  ])
  return { upcoming, past, sent, cancelled }
}

export type Ticket = Awaited<ReturnType<typeof getTickets>>['upcoming'][number]
