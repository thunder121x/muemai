import { and, asc, eq, gt, min } from 'drizzle-orm'
import { db } from '@/db/client'
import { houses, workshopRounds, workshops } from '@/db/schema'
import type { Locale } from '@/i18n/routing'

const DEFAULT_LIMIT = 3
const DEFAULT_ROUND_LIMIT = 5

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

/** One workshop with its next rounds, or null if there is no such workshop. */
export async function getWorkshop(
  slug: string,
  locale: Locale,
  { now = new Date(), roundLimit = DEFAULT_ROUND_LIMIT } = {},
) {
  const isThai = locale === 'th'

  const [workshop] = await db
    .select({
      id: workshops.id,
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

  const rounds = await db
    .select({
      id: workshopRounds.id,
      startsAt: workshopRounds.startsAt,
      endsAt: workshopRounds.endsAt,
      capacity: workshopRounds.capacity,
    })
    .from(workshopRounds)
    .where(and(eq(workshopRounds.workshopId, workshop.id), gt(workshopRounds.startsAt, now)))
    .orderBy(asc(workshopRounds.startsAt))
    .limit(roundLimit)

  return { ...workshop, rounds }
}

export type WorkshopDetail = NonNullable<Awaited<ReturnType<typeof getWorkshop>>>
