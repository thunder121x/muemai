const HOUR_MS = 3_600_000
const OPENS_BEFORE_MS = 2 * HOUR_MS
const CLOSES_AFTER_MS = 7 * 24 * HOUR_MS

type Round = { startsAt: Date; endsAt: Date }

/** Rounds that ended before this are closed, and their list of people is no longer shown. */
export const getOldestEnd = (now: Date) => new Date(now.getTime() - CLOSES_AFTER_MS)

/** Rounds that start after this can't be checked in yet. */
export const getLatestStart = (now: Date) => new Date(now.getTime() + OPENS_BEFORE_MS)

export const isCheckInOpen = ({ startsAt, endsAt }: Round, now: Date) =>
  startsAt <= getLatestStart(now) && endsAt > getOldestEnd(now)
