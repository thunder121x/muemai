import { index, jsonb, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import type { ClassForm } from '../../features/teach/classes/class-form'
import { user } from './auth'
import { houses } from './catalog'

const createdAt = timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

export const proposalStatusEnum = pgEnum('proposal_status', ['draft', 'waiting', 'returned'])

/**
 * A new class, or changes to one that is already open, until an admin approves them. They are
 * kept apart from `workshops`, so nothing unapproved can be shown or booked.
 */
export const classProposals = pgTable(
  'class_proposals',
  {
    /** The same id as the class in `workshops`, now or once it is approved. */
    id: uuid('id').primaryKey().defaultRandom(),
    houseId: uuid('house_id')
      .notNull()
      .references(() => houses.id, { onDelete: 'cascade' }),
    status: proposalStatusEnum('status').notNull(),
    /** What the teacher typed. It may be incomplete while it is a draft. */
    content: jsonb('content').$type<ClassForm>().notNull(),
    /** Why it was sent back. */
    reason: text('reason'),
    /** New with every change and never used again, so an admin can only approve what they saw. */
    revision: uuid('revision').notNull().defaultRandom(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('class_proposals_house_id_idx').on(table.houseId),
    index('class_proposals_status_idx').on(table.status, table.updatedAt),
  ],
)

/** Who added which photo. The file is in the photo storage, under the same id. */
export const photos = pgTable(
  'photos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    createdAt,
  },
  (table) => [index('photos_user_id_idx').on(table.userId, table.createdAt)],
)

/** People who approve classes. Added with `pnpm admin:add`, never from the app. */
export const admins = pgTable('admins', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  createdAt,
})
