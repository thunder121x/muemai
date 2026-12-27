import { sql } from 'drizzle-orm'
import { check, integer, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { REVIEW_TAGS } from '../../features/reviews/tags'
import { bookings } from './booking'

export const reviewTagEnum = pgEnum('review_tag', REVIEW_TAGS)

/** Written by the person who booked, after the teacher checked them in. One for each booking. */
export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .unique()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    tags: reviewTagEnum('tags').array().notNull().default([]),
    body: text('body').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check('reviews_rating_in_range', sql`${table.rating} between 1 and 5`)],
)
