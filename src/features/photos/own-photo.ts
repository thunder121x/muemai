import { and, eq } from 'drizzle-orm'
import { photos } from '@/db/schema'
import type { Transaction } from '@/features/booking/seats'
import { getPhotoId } from './photo-path'

/** The id of a photo this person added, or null for everything else. */
export async function findOwnPhoto(tx: Transaction, userId: string, path: string) {
  const id = getPhotoId(path)
  if (!id) return null
  const isOwn = and(eq(photos.id, id), eq(photos.userId, userId))
  return (await tx.$count(photos, isOwn)) === 1 ? id : null
}
