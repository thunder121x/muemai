import { and, isNotNull, lte, or, sql } from 'drizzle-orm'
import { bookings, workshopRounds } from '@/db/schema'

const HOUR_MS = 3_600_000
/** Teachers who forget to finish a class must not cost anyone their stain. */
const COLOR_WAIT_HOURS = 24

/** The teacher finished it, maybe a little early, or its time is up. */
export const isClassOver = (now: Date) =>
  or(isNotNull(workshopRounds.finishedAt), lte(workshopRounds.endsAt, now))

/** Someone who comes late to a class that was finished early still needs their ticket. */
export const isBookingOver = (now: Date) =>
  or(
    lte(workshopRounds.endsAt, now),
    and(isNotNull(workshopRounds.finishedAt), isNotNull(bookings.checkedInAt)),
  )

/** Classes that ended before this gave out their color by themselves. */
export const getColorDeadline = (now: Date) => new Date(now.getTime() - COLOR_WAIT_HOURS * HOUR_MS)

/** The people who came have their stain, and can write a review. */
export const isColorGiven = (now: Date) =>
  or(isNotNull(workshopRounds.finishedAt), lte(workshopRounds.endsAt, getColorDeadline(now)))

export const wasColorGiven = (
  { endsAt, finishedAt }: { endsAt: Date; finishedAt: Date | null },
  now: Date,
) => finishedAt !== null || endsAt <= getColorDeadline(now)

export const colorGivenAt = sql`coalesce(${workshopRounds.finishedAt}, ${workshopRounds.endsAt} + make_interval(hours => ${COLOR_WAIT_HOURS}))`
