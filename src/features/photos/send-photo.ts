import { uploadPhoto, type UploadResult } from './actions'
import { shrinkPhoto } from './shrink-photo'

export type PhotoProblem = Exclude<UploadResult['status'], 'added'>

/** Runs in the browser. Someone who isn't a teacher says which class the photo is about. */
export async function sendPhoto(file: File, bookingId?: string): Promise<UploadResult> {
  try {
    const photo = await shrinkPhoto(file)
    if (!photo) return { status: 'unreadable' }
    const form = new FormData()
    form.set('photo', photo, 'photo.jpg')
    if (bookingId) form.set('bookingId', bookingId)
    return await uploadPhoto(form)
  } catch (error) {
    console.error('Could not send the photo', error)
    return { status: 'failed' }
  }
}
