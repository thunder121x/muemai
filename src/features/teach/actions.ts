'use server'

import { revalidatePath } from 'next/cache'
import { getSession } from '@/features/auth/session'
import { describeError } from '@/lib/describe-error'
import { checkIn, checkInSchema } from './check-in'
import { finishClass, finishClassSchema, type FinishClassResult } from './finish-class'

/** gone: the booking was just cancelled, or the class is no longer open for check-in. */
export type AttendanceResult = 'saved' | 'gone' | 'failed' | 'signedOut'

export async function setAttendance(input: unknown): Promise<AttendanceResult> {
  const request = checkInSchema.safeParse(input)
  if (!request.success) return 'failed'

  const session = await getSession()
  if (!session) return 'signedOut'

  try {
    const isSaved = await checkIn({ ...request.data, teacherId: session.user.id })
    // Refreshing now would remove the person, and with them the message that says why.
    if (!isSaved) return 'gone'
    revalidatePath('/', 'layout')
    return 'saved'
  } catch (error) {
    console.error('Could not check someone in', describeError(error))
    return 'failed'
  }
}

export async function finishClassAction(
  input: unknown,
): Promise<FinishClassResult | 'failed' | 'signedOut'> {
  const request = finishClassSchema.safeParse(input)
  if (!request.success) return 'failed'

  try {
    const session = await getSession()
    if (!session) return 'signedOut'
    const result = await finishClass({ ...request.data, teacherId: session.user.id })
    if (result === 'finished') revalidatePath('/', 'layout')
    return result
  } catch (error) {
    console.error('Could not finish a class', describeError(error))
    return 'failed'
  }
}
