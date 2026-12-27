'use server'

import { revalidatePath } from 'next/cache'
import { getSession } from '@/features/auth/session'
import { describeError } from '@/lib/describe-error'
import { saveProfile } from './profile'
import { profileSchema } from './schemas'

export async function updateProfile(input: unknown): Promise<'saved' | 'failed' | 'signedOut'> {
  const profile = profileSchema.safeParse(input)
  if (!profile.success) return 'failed'

  const session = await getSession()
  if (!session) return 'signedOut'

  try {
    await saveProfile(session.user.id, profile.data)
  } catch (error) {
    console.error('Could not save a profile', describeError(error))
    return 'failed'
  }
  // The name is in the menu of every page.
  revalidatePath('/', 'layout')
  return 'saved'
}
