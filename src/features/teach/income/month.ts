import { z } from 'zod'
import { getBangkokDate } from '@/lib/format'

/** "2027-01", a calendar month in Thailand. */
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)

export const getMonthOf = (date: Date) => getBangkokDate(date).slice(0, 7)

const DAY_MS = 86_400_000
const MAX_MONTH_DAYS = 31

/** `end` is the first moment of the next month. */
export function getMonthRange(month: string) {
  const start = new Date(`${month}-01T00:00:00+07:00`)
  // The 1st plus 31 days is always in the next month.
  const next = getMonthOf(new Date(start.getTime() + MAX_MONTH_DAYS * DAY_MS))
  const previous = getMonthOf(new Date(start.getTime() - DAY_MS))
  return { start, end: new Date(`${next}-01T00:00:00+07:00`), previous, next }
}
