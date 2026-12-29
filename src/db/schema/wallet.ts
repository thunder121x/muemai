import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from './auth'
import { bookings } from './booking'

const createdAt = timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

/** Someone started to add money. It only counts once there is a wallet entry for it. */
export const walletTopUps = pgTable(
  'wallet_top_ups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    amountSatang: integer('amount_satang').notNull(),
    /** What they were booking when the wallet turned out to be short. */
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
    /** Stripe's payment page. */
    checkoutSessionId: text('checkout_session_id').unique(),
    createdAt,
  },
  (table) => [
    index('wallet_top_ups_user_id_idx').on(table.userId, table.createdAt),
    index('wallet_top_ups_booking_id_idx').on(table.bookingId),
    check('wallet_top_ups_amount_positive', sql`${table.amountSatang} > 0`),
  ],
)

export const walletEntryKindEnum = pgEnum('wallet_entry_kind', ['topUp', 'payment', 'refund'])

/**
 * Every movement of money in the wallets. Entries are only ever added, never changed, and a
 * balance is always the sum of them. Each top-up, payment and refund can be here only once.
 */
export const walletEntries = pgTable(
  'wallet_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    kind: walletEntryKindEnum('kind').notNull(),
    /** Below zero for payments. */
    amountSatang: integer('amount_satang').notNull(),
    topUpId: uuid('top_up_id')
      .unique()
      .references(() => walletTopUps.id, { onDelete: 'restrict' }),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'restrict' }),
    createdAt,
  },
  (table) => [
    index('wallet_entries_user_id_idx').on(table.userId, table.createdAt),
    uniqueIndex('wallet_entries_booking_kind_unique').on(table.bookingId, table.kind),
    check(
      'wallet_entries_amount_fits_kind',
      sql`case when ${table.kind} = 'payment' then ${table.amountSatang} < 0 else ${table.amountSatang} > 0 end`,
    ),
    check(
      'wallet_entries_source_fits_kind',
      sql`case when ${table.kind} = 'topUp' then ${table.topUpId} is not null and ${table.bookingId} is null else ${table.topUpId} is null and ${table.bookingId} is not null end`,
    ),
  ],
)
