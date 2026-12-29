import { and, asc, eq, gte, isNotNull, lt, lte, min, or, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, workshopRounds, workshops } from '@/db/schema'
import { isRoundOn } from '@/features/booking/seats'
import type { Locale } from '@/i18n/routing'
import { isClassOver } from '../class-over'
import { getMonthRange, getMonthOf } from './month'

const isConfirmed = eq(bookings.status, 'confirmed')
/** Big numbers, because 50 people at the highest price don't fit before dividing by 10,000. */
const paidSatang = sql`${bookings.priceSatang}::bigint * ${bookings.people}`
const keptSatang = sql`(${paidSatang} - coalesce(${bookings.refundSatang}, 0))`
const sumOf = (amount: ReturnType<typeof sql>) => sql`coalesce(sum(${amount}), 0)`.mapWith(Number)

type IncomeRequest = { houseId: string; locale: Locale; month?: string; now?: Date }

/**
 * What one month of classes brought in, class by class. Only classes that are over count.
 * Someone who cancelled too late for a full refund counts with the part that was kept.
 */
export async function getIncome({ houseId, locale, month, now = new Date() }: IncomeRequest) {
  const isPastClass = and(
    eq(workshops.houseId, houseId),
    isRoundOn,
    lte(workshopRounds.startsAt, now),
    isClassOver(now),
  )
  const [first] = await db
    .select({ startsAt: min(workshopRounds.startsAt) })
    .from(workshopRounds)
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .where(isPastClass)
  const thisMonth = getMonthOf(now)
  const firstMonth = first?.startsAt ? getMonthOf(first.startsAt) : thisMonth
  const isKnown = month !== undefined && month >= firstMonth && month <= thisMonth
  const shown = isKnown ? month : thisMonth
  const { start, end, previous, next } = getMonthRange(shown)

  const classes = await db
    .select({
      id: workshopRounds.id,
      title: locale === 'th' ? workshops.titleTh : workshops.titleEn,
      craft: workshops.craft,
      startsAt: workshopRounds.startsAt,
      people: sql`coalesce(sum(${bookings.people}) filter (where ${isConfirmed}), 0)`.mapWith(
        Number,
      ),
      earnedSatang: sumOf(keptSatang),
      feeSatang: sumOf(sql`${keptSatang} * ${bookings.feeBasisPoints} / 10000`),
      hasLateCancellation: sql<boolean>`bool_or(not (${isConfirmed}))`,
    })
    .from(workshopRounds)
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .innerJoin(bookings, eq(bookings.roundId, workshopRounds.id))
    .where(
      and(
        isPastClass,
        gte(workshopRounds.startsAt, start),
        lt(workshopRounds.startsAt, end),
        or(
          isConfirmed,
          and(
            eq(bookings.status, 'cancelled'),
            isNotNull(bookings.refundSatang),
            sql`${keptSatang} > 0`,
          ),
        ),
      ),
    )
    .groupBy(workshopRounds.id, workshops.id)
    .orderBy(asc(workshopRounds.startsAt))

  const total = (key: 'people' | 'earnedSatang' | 'feeSatang') =>
    classes.reduce((sum, item) => sum + item[key], 0)
  const earnedSatang = total('earnedSatang')
  const feeSatang = total('feeSatang')
  return {
    monthStart: start,
    previousMonth: previous >= firstMonth ? previous : null,
    nextMonth: next <= thisMonth ? next : null,
    classes: classes.toReversed(),
    people: total('people'),
    earnedSatang,
    feeSatang,
    ownSatang: earnedSatang - feeSatang,
  }
}

export type Income = Awaited<ReturnType<typeof getIncome>>
