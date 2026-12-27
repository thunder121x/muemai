import { and, asc, eq, gt, min } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, houses, workshopRounds, workshops } from '@/db/schema'
import { getBookingCutoff } from '@/features/booking/cutoff'
import { seatsTaken, takesSeats } from '@/features/booking/seats'
import type { Locale } from '@/i18n/routing'

const DEFAULT_LIMIT = 3
const DEFAULT_ROUND_LIMIT = 5

/** Beginner workshops with a round that can still be booked, soonest first. */
export async function getUpcomingBeginnerWorkshops(
  locale: Locale,
  { now = new Date(), limit = DEFAULT_LIMIT } = {},
) {
  const isThai = locale === 'th'
  const nextStart = min(workshopRounds.startsAt)

  const rows = await db
    .select({
      slug: workshops.slug,
      title: isThai ? workshops.titleTh : workshops.titleEn,
      imagePath: workshops.imagePath,
      imageAlt: isThai ? workshops.imageAltTh : workshops.imageAltEn,
      priceSatang: workshops.priceSatang,
      house: isThai ? houses.nameTh : houses.nameEn,
      district: isThai ? houses.districtTh : houses.districtEn,
      province: isThai ? houses.provinceTh : houses.provinceEn,
      startsAt: nextStart,
    })
    .from(workshops)
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .innerJoin(workshopRounds, eq(workshopRounds.workshopId, workshops.id))
    .where(
      and(
        eq(workshops.isBeginnerFriendly, true),
        gt(workshopRounds.startsAt, getBookingCutoff(now)),
      ),
    )
    .groupBy(workshops.id, houses.id)
    .orderBy(asc(nextStart), asc(workshops.slug))
    .limit(limit)

  // min() is typed as nullable, but the inner join guarantees at least one round.
  return rows.flatMap(({ startsAt, ...row }) => (startsAt ? [{ ...row, startsAt }] : []))
}

export type WorkshopSummary = Awaited<ReturnType<typeof getUpcomingBeginnerWorkshops>>[number]

type WorkshopOptions = {
  now?: Date
  roundLimit?: number
  /** Listed even when it comes after the limit, because a link can point to it. */
  roundId?: string
  /** Leaves out this visitor's own hold, which they can still change. */
  userId?: string
}

/** One workshop with the next rounds to book, or null if there is no such workshop. */
export async function getWorkshop(
  slug: string,
  locale: Locale,
  { now = new Date(), roundLimit = DEFAULT_ROUND_LIMIT, userId, roundId }: WorkshopOptions = {},
) {
  const isThai = locale === 'th'

  const [workshop] = await db
    .select({
      id: workshops.id,
      slug: workshops.slug,
      title: isThai ? workshops.titleTh : workshops.titleEn,
      description: isThai ? workshops.descriptionTh : workshops.descriptionEn,
      included: isThai ? workshops.includedTh : workshops.includedEn,
      imagePath: workshops.imagePath,
      imageAlt: isThai ? workshops.imageAltTh : workshops.imageAltEn,
      priceSatang: workshops.priceSatang,
      isBeginnerFriendly: workshops.isBeginnerFriendly,
      isSoloFriendly: workshops.isSoloFriendly,
      house: {
        slug: houses.slug,
        name: isThai ? houses.nameTh : houses.nameEn,
        district: isThai ? houses.districtTh : houses.districtEn,
        province: isThai ? houses.provinceTh : houses.provinceEn,
        teachesInEnglish: houses.teachesInEnglish,
      },
    })
    .from(workshops)
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .where(eq(workshops.slug, slug))
  if (!workshop) return null

  const rounds = await getRounds(workshop.id, { now, roundLimit, userId })
  if (!roundId || rounds.some(({ id }) => id === roundId)) return { ...workshop, rounds }

  const chosen = await getRounds(workshop.id, { now, roundLimit: 1, userId, roundId })
  return { ...workshop, rounds: [...rounds, ...chosen] }
}

type RoundOptions = Omit<WorkshopOptions, 'now' | 'roundLimit'> & {
  now: Date
  roundLimit: number
}

/** The coming rounds, or only `roundId` when it is given. */
function getRounds(workshopId: string, { now, roundLimit, userId, roundId }: RoundOptions) {
  return db
    .select({
      id: workshopRounds.id,
      startsAt: workshopRounds.startsAt,
      endsAt: workshopRounds.endsAt,
      capacity: workshopRounds.capacity,
      seatsTaken,
    })
    .from(workshopRounds)
    .leftJoin(bookings, and(eq(bookings.roundId, workshopRounds.id), takesSeats(now, userId)))
    .where(
      and(
        eq(workshopRounds.workshopId, workshopId),
        gt(workshopRounds.startsAt, getBookingCutoff(now)),
        roundId ? eq(workshopRounds.id, roundId) : undefined,
      ),
    )
    .groupBy(workshopRounds.id)
    .orderBy(asc(workshopRounds.startsAt))
    .limit(roundLimit)
}

export type WorkshopDetail = NonNullable<Awaited<ReturnType<typeof getWorkshop>>>
