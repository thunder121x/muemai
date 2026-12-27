'use server'

import { z } from 'zod'
import { getSession } from '@/features/auth/session'
import { describeError } from '@/lib/describe-error'
import { setHandSeen } from './queries'

/**
 * Remembers which stains were on the screen, by when the newest of them appeared.
 * Nothing is refreshed: the new stain should stay as long as they look at it.
 */
export async function markHandSeen(newestStainAt: unknown): Promise<void> {
  const newest = z.date().safeParse(newestStainAt)
  if (!newest.success) return

  const session = await getSession()
  if (!session) return

  try {
    const until = new Date(Math.min(newest.data.getTime(), Date.now()))
    await setHandSeen(session.user.id, until)
  } catch (error) {
    // The stain drips on again next time, which is no reason to bother anyone.
    console.error('Could not remember that a hand was seen', describeError(error))
  }
}
