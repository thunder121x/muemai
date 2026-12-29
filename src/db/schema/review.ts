import { sql } from 'drizzle-orm'
import {
  check,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { MAX_PHOTOS, REVIEW_TAGS } from '../../features/reviews/tags'
import { bookings } from './booking'
import { photos } from './teaching'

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
    /** The teacher's answer. There is one, and it stays as it is. */
    reply: text('reply'),
    repliedAt: timestamp('replied_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('reviews_rating_in_range', sql`${table.rating} between 1 and 5`),
    check('reviews_reply_has_date', sql`(${table.reply} is null) = (${table.repliedAt} is null)`),
  ],
)

export const reviewPhotos = pgTable(
  'review_photos',
  {
    reviewId: uuid('review_id')
      .notNull()
      .references(() => reviews.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    photoId: uuid('photo_id')
      .notNull()
      .unique()
      .references(() => photos.id, { onDelete: 'cascade' }),
    /** What is in the photo, for people who can't see it. */
    alt: text('alt').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.reviewId, table.position] }),
    check(
      'review_photos_position_in_range',
      sql`${table.position} between 1 and ${sql.raw(String(MAX_PHOTOS))}`,
    ),
  ],
)
