'use server'

import { revalidatePath } from 'next/cache'
import { getSession } from '@/features/auth/session'
import { describeError } from '@/lib/describe-error'
import { reviewSchema, writeReview } from './write-review'

export async function sendReview(
  input: unknown,
): Promise<'saved' | 'closed' | 'failed' | 'signedOut'> {
  const review = reviewSchema.safeParse(input)
  if (!review.success) return 'failed'

  const session = await getSession()
  if (!session) return 'signedOut'

  try {
    const result = await writeReview({ ...review.data, userId: session.user.id })
    revalidatePath('/', 'layout')
    return result
  } catch (error) {
    console.error('Could not save a review', describeError(error))
    return 'failed'
  }
}
