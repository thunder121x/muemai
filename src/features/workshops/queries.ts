import { and, asc, eq, gt, min } from 'drizzle-orm'
import { db } from '@/db/client'
import { houses, workshopRounds, workshops } from '@/db/schema'
import type { Locale } from '@/i18n/routing'

const DEFAULT_LIMIT = 3

/** Beginner workshops with a round still to come, soonest first. */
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
    .where(and(eq(workshops.isBeginnerFriendly, true), gt(workshopRounds.startsAt, now)))
    .groupBy(workshops.id, houses.id)
    .orderBy(asc(nextStart), asc(workshops.slug))
    .limit(limit)

  // min() is typed as nullable, but the inner join guarantees at least one round.
  return rows.flatMap(({ startsAt, ...row }) => (startsAt ? [{ ...row, startsAt }] : []))
}

export type WorkshopSummary = Awaited<ReturnType<typeof getUpcomingBeginnerWorkshops>>[number]
