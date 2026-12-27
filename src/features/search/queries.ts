import { and, asc, eq, exists, gte, inArray, lt, lte, not, sql, type SQL } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, houses, workshopRounds, workshops } from '@/db/schema'
import { getBookingCutoff } from '@/features/booking/cutoff'
import { seatsTaken, takesSeats } from '@/features/booking/seats'
import type { Locale } from '@/i18n/routing'
import { BUDGET_SATANG, type Filters } from './filters'
import { getPeriodRange } from './period'

/** Enough for this many classes. Paging can wait until there are more. */
const MAX_RESULTS = 60
const SATURDAY_AND_SUNDAY = [6, 7]

type SearchOptions = {
  now?: Date
  /** Seats this person is holding still count as free for them, as on the workshop page. */
  userId?: string
  /** Only the classes of this house. */
  houseId?: string
}

/** Workshops with a round that fits the search and still has a seat, soonest first. */
export async function searchWorkshops(
  filters: Filters,
  locale: Locale,
  { now = new Date(), userId, houseId }: SearchOptions = {},
) {
  const isThai = locale === 'th'

  const found = db
    // One row for each workshop: its first round that fits.
    .selectDistinctOn([workshops.id], {
      slug: workshops.slug,
      title: isThai ? workshops.titleTh : workshops.titleEn,
      imagePath: workshops.imagePath,
      imageAlt: isThai ? workshops.imageAltTh : workshops.imageAltEn,
      priceSatang: workshops.priceSatang,
      house: isThai ? houses.nameTh : houses.nameEn,
      district: isThai ? houses.districtTh : houses.districtEn,
      province: isThai ? houses.provinceTh : houses.provinceEn,
      startsAt: workshopRounds.startsAt,
      roundId: workshopRounds.id,
    })
    .from(workshops)
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .innerJoin(workshopRounds, eq(workshopRounds.workshopId, workshops.id))
    .where(
      and(
        houseId ? eq(workshops.houseId, houseId) : undefined,
        ...getWorkshopConditions(filters),
        ...getRoundConditions(filters, now, userId),
      ),
    )
    .orderBy(workshops.id, asc(workshopRounds.startsAt))
    .as('found')

  return db.select().from(found).orderBy(asc(found.startsAt), asc(found.slug)).limit(MAX_RESULTS)
}

export type SearchResult = Awaited<ReturnType<typeof searchWorkshops>>[number]

function getWorkshopConditions({ craft, province, beginner, budget, english }: Filters) {
  return [
    craft && eq(workshops.craft, craft),
    province && eq(houses.provinceEn, province),
    beginner && eq(workshops.isBeginnerFriendly, true),
    budget && lte(workshops.priceSatang, BUDGET_SATANG),
    english && eq(houses.teachesInEnglish, true),
  ].filter((condition): condition is SQL => Boolean(condition))
}

function getRoundConditions({ when, weekends }: Filters, now: Date, userId?: string) {
  const range = when && getPeriodRange(when, now)
  const weekday = sql<number>`extract(isodow from ${workshopRounds.startsAt} at time zone 'Asia/Bangkok')`
  const isFull = exists(
    db
      .select({ one: sql`1` })
      .from(bookings)
      .where(and(eq(bookings.roundId, workshopRounds.id), takesSeats(now, userId)))
      .having(gte(seatsTaken, workshopRounds.capacity)),
  )

  return [
    sql`${workshopRounds.startsAt} > ${getBookingCutoff(now)}`,
    range && gte(workshopRounds.startsAt, range.from),
    range && lt(workshopRounds.startsAt, range.to),
    weekends && inArray(weekday, SATURDAY_AND_SUNDAY),
    not(isFull),
  ].filter((condition): condition is SQL => Boolean(condition))
}

export type WaysOut = { anyDay?: Filters; anyProvince?: Filters }

/** For a search that found nothing: wider searches that do find something. */
export async function getWaysOut(
  filters: Filters,
  locale: Locale,
  options: SearchOptions,
): Promise<WaysOut> {
  const ifFound = async (isUsed: boolean, wider: Filters) => {
    if (!isUsed) return undefined
    const results = await searchWorkshops(wider, locale, options)
    return results.length > 0 ? wider : undefined
  }

  const [anyDay, anyProvince] = await Promise.all([
    ifFound(Boolean(filters.when || filters.weekends), {
      ...filters,
      when: undefined,
      weekends: undefined,
    }),
    ifFound(Boolean(filters.province), { ...filters, province: undefined }),
  ])
  return { anyDay, anyProvince }
}

/** Every province with a workshop, for the search form. */
export async function getProvinces(locale: Locale) {
  const name = locale === 'th' ? houses.provinceTh : houses.provinceEn
  const rows = await db
    .selectDistinct({ value: houses.provinceEn, name })
    .from(houses)
    .innerJoin(workshops, eq(workshops.houseId, houses.id))
  return rows.toSorted((a, b) => a.name.localeCompare(b.name, locale))
}

export type Province = Awaited<ReturnType<typeof getProvinces>>[number]
