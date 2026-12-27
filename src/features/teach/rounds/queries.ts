import { and, asc, eq, gt, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, workshopRounds, workshops } from '@/db/schema'
import { isRoundOn, seatsTaken } from '@/features/booking/seats'
import type { Locale } from '@/i18n/routing'

const MAX_ROUNDS = 100

type RoundsOf = { houseId: string; locale: Locale; now?: Date; roundId?: string }

/** Dates that have not started, soonest first, with the people who paid. */
export async function getComingRounds({ houseId, locale, now = new Date(), roundId }: RoundsOf) {
  return db
    .select({
      id: workshopRounds.id,
      title: locale === 'th' ? workshops.titleTh : workshops.titleEn,
      startsAt: workshopRounds.startsAt,
      endsAt: workshopRounds.endsAt,
      capacity: workshopRounds.capacity,
      people: seatsTaken,
      paidSatang: sql<number>`coalesce(sum(${bookings.people} * ${bookings.priceSatang}), 0)::int`,
    })
    .from(workshopRounds)
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .leftJoin(
      bookings,
      and(eq(bookings.roundId, workshopRounds.id), eq(bookings.status, 'confirmed')),
    )
    .where(
      and(
        eq(workshops.houseId, houseId),
        isRoundOn,
        gt(workshopRounds.startsAt, now),
        roundId ? eq(workshopRounds.id, roundId) : undefined,
      ),
    )
    .groupBy(workshopRounds.id, workshops.id)
    .orderBy(asc(workshopRounds.startsAt))
    .limit(MAX_ROUNDS)
}

export type ComingRound = Awaited<ReturnType<typeof getComingRounds>>[number]

/** Approved classes, which can have dates. */
export function getOpenClasses(houseId: string, locale: Locale) {
  return db
    .select({
      id: workshops.id,
      title: locale === 'th' ? workshops.titleTh : workshops.titleEn,
      groupSize: workshops.groupSize,
      durationMinutes: workshops.durationMinutes,
    })
    .from(workshops)
    .where(eq(workshops.houseId, houseId))
    .orderBy(asc(workshops.createdAt))
}

export type OpenClass = Awaited<ReturnType<typeof getOpenClasses>>[number]
