import { and, eq, gt } from 'drizzle-orm'
import { db } from '@/db/client'
import { photos } from '@/db/schema'
import { lockPerson } from '@/features/booking/seats'
import { saveFile } from '@/lib/storage'
import { cleanPhoto } from './clean-photo'
import { getPhotoName, getPhotoPath } from './photo-path'

export const PHOTOS_PER_DAY = 30
const DAY_MS = 86_400_000

export type AddedPhoto = { status: 'added'; path: string } | { status: 'unreadable' | 'limit' }

/** Failed tries count towards the limit too, because each one takes work. */
export async function addPhoto(
  userId: string,
  bytes: Uint8Array,
  now = new Date(),
): Promise<AddedPhoto> {
  const id = await db.transaction(async (tx) => {
    await lockPerson(tx, userId)
    const since = new Date(now.getTime() - DAY_MS)
    const used = await tx.$count(
      photos,
      and(eq(photos.userId, userId), gt(photos.createdAt, since)),
    )
    if (used >= PHOTOS_PER_DAY) return null
    const [photo] = await tx
      .insert(photos)
      .values({ userId, createdAt: now })
      .returning({ id: photos.id })
    return photo?.id ?? null
  })
  if (!id) return { status: 'limit' }

  const photo = await cleanPhoto(bytes)
  if (!photo) return { status: 'unreadable' }
  await saveFile(getPhotoName(id), photo, 'image/webp')
  return { status: 'added', path: getPhotoPath(id) }
}
