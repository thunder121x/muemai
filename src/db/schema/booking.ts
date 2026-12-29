import { sql } from 'drizzle-orm'
import {
  boolean,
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

/**
 * held: seats kept until `heldUntil`. confirmed: paid. released: never became a booking.
 * cancelled: was confirmed, then given up by the person who booked.
 */
export const bookingStatusEnum = pgEnum('booking_status', [
  'held',
  'confirmed',
  'released',
  'cancelled',
])

/** Our part of what people pay, in hundredths of a percent: 15%. */
export const SERVICE_FEE_BASIS_POINTS = 1500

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
    /** Saved with each booking, so a later change of the fee doesn't affect it. */
    feeBasisPoints: integer('fee_basis_points').notNull().default(SERVICE_FEE_BASIS_POINTS),
    heldUntil: timestamp('held_until', { withTimezone: true }).notNull(),
    noteToTeacher: text('note_to_teacher'),
    /** When the teacher marked the person who booked as present. */
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
    /** Stripe's payment page. Once set, the round, group size and price can't change. */
    checkoutSessionId: text('checkout_session_id').unique(),
    paymentIntentId: text('payment_intent_id'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    isPaidFromWallet: boolean('is_paid_from_wallet').notNull().default(false),
    /** Set once a ticket is sent to a friend. Refunds still go to this person. */
    paidByUserId: text('paid_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
    /** Of the link that lets a friend take over the ticket. The link itself is never saved. */
    transferTokenHash: text('transfer_token_hash').unique(),
    /** When it was moved to another date. That can be done once. */
    movedAt: timestamp('moved_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    /** What a cancelled booking gives back, decided when it was cancelled. */
    refundSatang: integer('refund_satang'),
    /** The refund went to the wallet of the person who paid, so Stripe has nothing to send. */
    isRefundToWallet: boolean('is_refund_to_wallet').notNull().default(false),
    /** When the money for a cancelled booking, or a payment that came too late, was sent back. */
    refundedAt: timestamp('refunded_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('bookings_round_id_idx').on(table.roundId),
    index('bookings_user_id_idx').on(table.userId, table.createdAt),
    index('bookings_paid_by_user_id_idx').on(table.paidByUserId),
    // One hold at a time, so nobody can keep seats in many rounds.
    uniqueIndex('bookings_one_hold_per_user')
      .on(table.userId)
      .where(sql`${table.status} = 'held'`),
    check('bookings_people_positive', sql`${table.people} > 0`),
    check('bookings_price_positive', sql`${table.priceSatang} > 0`),
    check('bookings_fee_is_a_part', sql`${table.feeBasisPoints} between 0 and 10000`),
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
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
  },
  (table) => [
    primaryKey({ columns: [table.bookingId, table.position] }),
    check('booking_guests_position_after_first', sql`${table.position} >= 2`),
  ],
)
