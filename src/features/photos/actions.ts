'use server'

import { getSession } from '@/features/auth/session'
import { getOwnHouse } from '@/features/teach/queries'
import { describeError } from '@/lib/describe-error'
import { addPhoto, type AddedPhoto } from './add-photo'

const MAX_BYTES = 3_500_000

export type UploadResult = AddedPhoto | { status: 'failed' | 'signedOut' }

/** Only teachers can add photos. */
export async function uploadPhoto(form: FormData): Promise<UploadResult> {
  const file = form.get('photo')
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) {
    return { status: 'unreadable' }
  }

  const session = await getSession()
  if (!session) return { status: 'signedOut' }

  try {
    if (!(await getOwnHouse(session.user.id, 'th'))) return { status: 'failed' }
    return await addPhoto(session.user.id, new Uint8Array(await file.arrayBuffer()))
  } catch (error) {
    console.error('Could not add a photo', describeError(error))
    return { status: 'failed' }
  }
}
