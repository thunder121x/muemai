'use server'

import { revalidatePath } from 'next/cache'
import { getSession } from '@/features/auth/session'
import { describeError } from '@/lib/describe-error'
import { saveClass, saveClassSchema } from './save-class'

export type SaveResult = 'saved' | 'failed' | 'signedOut'

export async function submitClass(input: unknown): Promise<SaveResult> {
  const request = saveClassSchema.safeParse(input)
  if (!request.success) return 'failed'

  const session = await getSession()
  if (!session) return 'signedOut'

  try {
    const id = await saveClass({ ...request.data, userId: session.user.id })
    if (!id) return 'failed'
    revalidatePath('/', 'layout')
    return 'saved'
  } catch (error) {
    console.error('Could not save a class', describeError(error))
    return 'failed'
  }
}
