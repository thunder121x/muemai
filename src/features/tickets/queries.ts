import { and, asc, desc, eq, gt, lte } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, houses, workshopRounds, workshops } from '@/db/schema'
import type { Locale } from '@/i18n/routing'

const MAX_TICKETS = 50

/** Paid classes: the ones to come, soonest first, and the ones that are over, latest first. */
export async function getTickets(userId: string, locale: Locale, now = new Date()) {
  const isThai = locale === 'th'
  const selectTickets = () =>
    db
      .select({
        id: bookings.id,
        people: bookings.people,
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
  const isMine = and(eq(bookings.userId, userId), eq(bookings.status, 'confirmed'))

  const [upcoming, past] = await Promise.all([
    selectTickets()
      .where(and(isMine, gt(workshopRounds.endsAt, now)))
      .orderBy(asc(workshopRounds.startsAt))
      .limit(MAX_TICKETS),
    selectTickets()
      .where(and(isMine, lte(workshopRounds.endsAt, now)))
      .orderBy(desc(workshopRounds.startsAt))
      .limit(MAX_TICKETS),
  ])
  return { upcoming, past }
}

export type Ticket = Awaited<ReturnType<typeof getTickets>>['upcoming'][number]
