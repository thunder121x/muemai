import { and, eq, gt, max, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { houses, workshopRounds, workshops } from '@/db/schema'
import { getBookingCutoff } from '@/features/booking/cutoff'
import { getReviews, getReviewSummary } from '@/features/reviews/queries'
import { searchWorkshops } from '@/features/search/queries'
import type { Locale } from '@/i18n/routing'

/** The rest are on their own page. */
const REVIEWS_SHOWN = 4

type HouseOptions = { now?: Date; userId?: string }

/** One house with its classes that still have a seat, or null if there is no such house. */
export async function getHouse(
  slug: string,
  locale: Locale,
  { now = new Date(), userId }: HouseOptions = {},
) {
  const isThai = locale === 'th'

  const [house] = await db
    .select({
      id: houses.id,
      name: isThai ? houses.nameTh : houses.nameEn,
      district: isThai ? houses.districtTh : houses.districtEn,
      province: isThai ? houses.provinceTh : houses.provinceEn,
      story: isThai ? houses.storyTh : houses.storyEn,
      teachesInEnglish: houses.teachesInEnglish,
      /** The largest coming class, or null when none is planned. */
      groupSize: max(workshopRounds.capacity),
      /** Only when it is true for every coming class here. */
      isSoloFriendly: sql<boolean>`coalesce(bool_and(${workshops.isSoloFriendly}) filter (where ${workshopRounds.id} is not null), false)`,
    })
    .from(houses)
    .leftJoin(workshops, eq(workshops.houseId, houses.id))
    .leftJoin(
      workshopRounds,
      and(
        eq(workshopRounds.workshopId, workshops.id),
        gt(workshopRounds.startsAt, getBookingCutoff(now)),
      ),
    )
    .where(eq(houses.slug, slug))
    .groupBy(houses.id)
  if (!house) return null

  const { id, ...details } = house
  const [classes, summary, reviews] = await Promise.all([
    searchWorkshops({}, locale, { now, userId, houseId: id }),
    getReviewSummary(id),
    getReviews(id, REVIEWS_SHOWN),
  ])
  return { ...details, slug, classes, summary, reviews }
}

export type House = NonNullable<Awaited<ReturnType<typeof getHouse>>>
