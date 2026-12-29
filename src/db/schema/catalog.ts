import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { CRAFTS } from '../../features/workshops/crafts'
import { user } from './auth'

const createdAt = timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

export const craftEnum = pgEnum('craft', CRAFTS)

/** A teacher's page, called a บ้าน in the app. */
export const houses = pgTable('houses', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  /** The teacher's account. Set with `pnpm houses:owner`. One house for each person. */
  ownerId: text('owner_id')
    .unique()
    .references(() => user.id, { onDelete: 'set null' }),
  nameTh: text('name_th').notNull(),
  nameEn: text('name_en').notNull(),
  districtTh: text('district_th').notNull(),
  districtEn: text('district_en').notNull(),
  provinceTh: text('province_th').notNull(),
  provinceEn: text('province_en').notNull(),
  /** The middle of the district, not the house itself. */
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  /** The teacher's own words: what they do and why they teach. */
  storyTh: text('story_th').notNull().default(''),
  storyEn: text('story_en').notNull().default(''),
  /** Every house teaches in Thai. */
  teachesInEnglish: boolean('teaches_in_english').notNull().default(false),
  createdAt,
})

/** Only approved classes. New ones and changes wait in `class_proposals`. */
export const workshops = pgTable(
  'workshops',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    houseId: uuid('house_id')
      .notNull()
      .references(() => houses.id, { onDelete: 'restrict' }),
    slug: text('slug').notNull().unique(),
    craft: craftEnum('craft').notNull(),
    titleTh: text('title_th').notNull(),
    titleEn: text('title_en').notNull(),
    descriptionTh: text('description_th').notNull().default(''),
    descriptionEn: text('description_en').notNull().default(''),
    /** What the teacher provides, one item each. */
    includedTh: text('included_th').array().notNull().default([]),
    includedEn: text('included_en').array().notNull().default([]),
    imagePath: text('image_path').notNull(),
    imageAltTh: text('image_alt_th').notNull(),
    imageAltEn: text('image_alt_en').notNull(),
    /** Price per person in satang (1 baht = 100 satang), so totals stay exact. */
    priceSatang: integer('price_satang').notNull(),
    /** What the teacher usually does. Each round has its own times and seats. */
    durationMinutes: integer('duration_minutes').notNull(),
    groupSize: integer('group_size').notNull(),
    isBeginnerFriendly: boolean('is_beginner_friendly').notNull().default(false),
    isSoloFriendly: boolean('is_solo_friendly').notNull().default(false),
    createdAt,
  },
  (table) => [
    index('workshops_house_id_idx').on(table.houseId),
    check('workshops_price_positive', sql`${table.priceSatang} > 0`),
    check('workshops_duration_positive', sql`${table.durationMinutes} > 0`),
    check('workshops_group_size_positive', sql`${table.groupSize} > 0`),
  ],
)

/** One scheduled class (รอบเรียน) of a workshop. */
export const workshopRounds = pgTable(
  'workshop_rounds',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workshopId: uuid('workshop_id')
      .notNull()
      .references(() => workshops.id, { onDelete: 'cascade' }),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    capacity: integer('capacity').notNull(),
    /** Set when the teacher cancels it. Nobody can book it any more, and everyone gets their money back. */
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    /** The teacher's words to the people who booked. */
    cancelReason: text('cancel_reason'),
    /** When the teacher finished the class and gave out the color. */
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    createdAt,
  },
  (table) => [
    // A cancelled time can be opened again.
    uniqueIndex('workshop_rounds_workshop_start_unique')
      .on(table.workshopId, table.startsAt)
      .where(sql`${table.cancelledAt} is null`),
    index('workshop_rounds_starts_at_idx').on(table.startsAt),
    check('workshop_rounds_capacity_positive', sql`${table.capacity} > 0`),
    check('workshop_rounds_ends_after_start', sql`${table.endsAt} > ${table.startsAt}`),
  ],
)
