const BOOKING_CLOSES_MS = 2 * 60 * 60_000

/** Only classes that start after this can still be booked, so teachers have time to prepare. */
export const getBookingCutoff = (now: Date) => new Date(now.getTime() + BOOKING_CLOSES_MS)
