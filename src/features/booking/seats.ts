import { and, eq, gt, ne, or, sql } from 'drizzle-orm'
import { bookings } from '@/db/schema'

/** Bookings that use up seats: confirmed ones, and holds that have not run out. */
export const takesSeats = (now: Date, exceptHoldOf?: string) =>
  or(
    eq(bookings.status, 'confirmed'),
    and(
      eq(bookings.status, 'held'),
      gt(bookings.heldUntil, now),
      exceptHoldOf ? ne(bookings.userId, exceptHoldOf) : undefined,
    ),
  )

export const seatsTaken = sql<number>`coalesce(sum(${bookings.people}), 0)::int`
