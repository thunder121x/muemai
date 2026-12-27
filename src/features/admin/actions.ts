'use server'

import { revalidatePath } from 'next/cache'
import { getSession } from '@/features/auth/session'
import { describeError } from '@/lib/describe-error'
import { getIsAdmin } from './admins'
import { decideClass, decisionSchema } from './review-class'

/** changed: the teacher or another admin did something first. */
export type DecisionResult = 'decided' | 'changed' | 'failed'

export async function decide(input: unknown): Promise<DecisionResult> {
  const decision = decisionSchema.safeParse(input)
  if (!decision.success) return 'failed'

  try {
    const session = await getSession()
    if (!session || !(await getIsAdmin(session.user.id))) return 'failed'
    // Refreshing after "changed" would take away the message that says why.
    if (!(await decideClass(decision.data))) return 'changed'
    revalidatePath('/', 'layout')
    return 'decided'
  } catch (error) {
    console.error('Could not decide about a class', describeError(error))
    return 'failed'
  }
}
