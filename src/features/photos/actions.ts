'use server'

import { getSession } from '@/features/auth/session'
import { bookingIdSchema } from '@/features/booking/schemas'
import { getReviewable } from '@/features/reviews/write-review'
import { getOwnHouse } from '@/features/teach/queries'
import { describeError } from '@/lib/describe-error'
import { addPhoto, type AddedPhoto } from './add-photo'

const MAX_BYTES = 3_500_000

export type UploadResult = AddedPhoto | { status: 'failed' | 'signedOut' }

/** For teachers, and for people who are writing a review of a class they went to. */
export async function uploadPhoto(form: FormData): Promise<UploadResult> {
  if (!(form instanceof FormData)) return { status: 'unreadable' }
  const file = form.get('photo')
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) {
    return { status: 'unreadable' }
  }

  const session = await getSession()
  if (!session) return { status: 'signedOut' }

  try {
    const userId = session.user.id
    const mayAdd = (await getOwnHouse(userId, 'th')) ?? (await findReviewable(form, userId))
    if (!mayAdd) return { status: 'failed' }
    return await addPhoto(userId, new Uint8Array(await file.arrayBuffer()))
  } catch (error) {
    console.error('Could not add a photo', describeError(error))
    return { status: 'failed' }
  }
}

async function findReviewable(form: FormData, userId: string) {
  const bookingId = bookingIdSchema.safeParse(form.get('bookingId'))
  return bookingId.success ? getReviewable({ bookingId: bookingId.data, userId }, 'th') : null
}
