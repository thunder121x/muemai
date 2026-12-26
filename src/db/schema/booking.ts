import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from './auth'
import { workshopRounds } from './catalog'

/** held: seats kept until `heldUntil`. released: ran out and was replaced, kept as a record. */
export const bookingStatusEnum = pgEnum('booking_status', ['held', 'confirmed', 'released'])

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    roundId: uuid('round_id')
      .notNull()
      .references(() => workshopRounds.id, { onDelete: 'restrict' }),
    status: bookingStatusEnum('status').notNull().default('held'),
    /** Including the person who books. */
    people: integer('people').notNull(),
    /** Price per person when the seats were held, so a later price change doesn't affect it. */
    priceSatang: integer('price_satang').notNull(),
    heldUntil: timestamp('held_until', { withTimezone: true }).notNull(),
    noteToTeacher: text('note_to_teacher'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('bookings_round_id_idx').on(table.roundId),
    index('bookings_user_id_idx').on(table.userId, table.createdAt),
    // One hold at a time, so nobody can keep seats in many rounds.
    uniqueIndex('bookings_one_hold_per_user')
      .on(table.userId)
      .where(sql`${table.status} = 'held'`),
    check('bookings_people_positive', sql`${table.people} > 0`),
    check('bookings_price_positive', sql`${table.priceSatang} > 0`),
  ],
)

/** Everyone except the person who books, who is always number 1. */
export const bookingGuests = pgTable(
  'booking_guests',
  {
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    name: text('name').notNull(),
    phone: text('phone'),
  },
  (table) => [
    primaryKey({ columns: [table.bookingId, table.position] }),
    check('booking_guests_position_after_first', sql`${table.position} >= 2`),
  ],
)
