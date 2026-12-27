import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db/client'
import { classProposals, houses, photos, workshops } from '@/db/schema'
import type { Transaction } from '@/features/booking/seats'
import { getPhotoId } from '@/features/photos/photo-path'
import { classFormSchema, readyClassSchema } from './class-form'

export const saveClassSchema = z
  .object({
    /** Missing for a new class. */
    id: z.uuid().optional(),
    form: classFormSchema,
    isSubmitted: z.boolean(),
  })
  .refine(({ form, isSubmitted }) => !isSubmitted || readyClassSchema.safeParse(form).success)

type SaveClass = z.output<typeof saveClassSchema> & { userId: string; now?: Date }

/**
 * Keeps a draft, or sends a class to be checked. An open class stays as it is until the change
 * is approved. Returns null when the class or the photo is not theirs, or its craft can't change.
 */
export async function saveClass({ userId, id, form, isSubmitted, now = new Date() }: SaveClass) {
  return db.transaction(async (tx) => {
    const [house] = await tx
      .select({ id: houses.id })
      .from(houses)
      .where(eq(houses.ownerId, userId))
      // Two saves at once run one after the other.
      .for('no key update')
    if (!house) return null

    const earlier = id ? await findEarlier(tx, house.id, id) : null
    if (id && !earlier) return null
    // Learners already have the colour of this craft on their hand.
    if (earlier?.openCraft && form.craft !== earlier.openCraft) return null
    const isSamePhoto = form.photo === '' || form.photo === earlier?.photo
    if (!isSamePhoto && !(await isOwnPhoto(tx, userId, form.photo))) return null

    const change = {
      status: isSubmitted ? ('waiting' as const) : ('draft' as const),
      content: form,
      updatedAt: now,
      // Still useful while they work on it. Gone once they send it again.
      ...(isSubmitted && { reason: null }),
    }
    const [saved] = await tx
      .insert(classProposals)
      .values({ id, houseId: house.id, ...change })
      .onConflictDoUpdate({
        target: classProposals.id,
        set: { ...change, revision: sql`gen_random_uuid()` },
        setWhere: eq(classProposals.houseId, house.id),
      })
      .returning({ id: classProposals.id })
    return saved?.id ?? null
  })
}

async function findEarlier(tx: Transaction, houseId: string, id: string) {
  const [proposal] = await tx
    .select({ content: classProposals.content })
    .from(classProposals)
    .where(and(eq(classProposals.id, id), eq(classProposals.houseId, houseId)))
  const [open] = await tx
    .select({ photo: workshops.imagePath, craft: workshops.craft })
    .from(workshops)
    .where(and(eq(workshops.id, id), eq(workshops.houseId, houseId)))
  if (!proposal && !open) return null
  return { photo: proposal?.content.photo ?? open?.photo, openCraft: open?.craft }
}

async function isOwnPhoto(tx: Transaction, userId: string, path: string) {
  const id = getPhotoId(path)
  if (!id) return false
  return (await tx.$count(photos, and(eq(photos.id, id), eq(photos.userId, userId)))) === 1
}
