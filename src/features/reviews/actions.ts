'use server'

import { revalidatePath } from 'next/cache'
import { getSession } from '@/features/auth/session'
import { describeError } from '@/lib/describe-error'
import { replySchema, replyToReview } from './reply'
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

export async function sendReply(
  input: unknown,
): Promise<'saved' | 'closed' | 'failed' | 'signedOut'> {
  const reply = replySchema.safeParse(input)
  if (!reply.success) return 'failed'

  try {
    const session = await getSession()
    if (!session) return 'signedOut'
    const result = await replyToReview({ ...reply.data, userId: session.user.id })
    // Refreshing after a refusal would take away the review, and the message that says why.
    if (result === 'saved') revalidatePath('/', 'layout')
    return result
  } catch (error) {
    console.error('Could not save a reply', describeError(error))
    return 'failed'
  }
}
