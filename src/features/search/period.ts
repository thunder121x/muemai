import { getBangkokDay } from '@/lib/format'
import type { Period } from './filters'

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS
const BANGKOK_OFFSET_MS = 7 * HOUR_MS
const DAYS_IN: Readonly<Record<'week' | 'month', number>> = { week: 7, month: 30 }

const MONDAY = 1
const SATURDAY = 6
const DAYS_PER_WEEK = 7

const getMidnight = (bangkokDay: number) => new Date(bangkokDay * DAY_MS - BANGKOK_OFFSET_MS)

/** 0 is Sunday. Day 0 of the count, 1 January 1970, was a Thursday. */
const getWeekday = (bangkokDay: number) => (bangkokDay + 4) % DAYS_PER_WEEK

/** From a moment up to, but not including, a midnight in Bangkok. */
export function getPeriodRange(period: Period, now: Date): { from: Date; to: Date } {
  const today = getBangkokDay(now)
  if (period !== 'weekend') return { from: now, to: getMidnight(today + DAYS_IN[period]) }

  const weekday = getWeekday(today)
  const nextMonday = today + ((MONDAY - weekday + DAYS_PER_WEEK) % DAYS_PER_WEEK || DAYS_PER_WEEK)
  const isWeekend = weekday === SATURDAY || weekday === 0
  return { from: isWeekend ? now : getMidnight(nextMonday - 2), to: getMidnight(nextMonday) }
}
