'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import type { z } from 'zod'
import { getSession } from '@/features/auth/session'
import { closeCancelledRounds, finishPayments } from '@/features/payment/close-cancelled-rounds'
import { describeError } from '@/lib/describe-error'
import {
  cancelRound,
  changeSeats,
  openRound,
  type CancelRoundResult,
  type ChangeSeatsResult,
  type OpenRoundResult,
} from './change-rounds'
import { cancelRoundSchema, changeSeatsSchema, openRoundSchema } from './schemas'

type Refused = 'invalid' | 'failed' | 'signedOut'

const isChanged = (result: OpenRoundResult | ChangeSeatsResult | CancelRoundResult) =>
  result === 'opened' ||
  result === 'cancelled' ||
  (typeof result === 'object' && result.status === 'changed')

/** Checks the input and who is asking, then shows the change on every page. */
async function runAsTeacher<
  Input,
  Result extends OpenRoundResult | ChangeSeatsResult | CancelRoundResult,
>(
  schema: z.ZodType<Input>,
  input: unknown,
  change: (request: Input & { userId: string }) => Promise<Result>,
): Promise<Result | Refused> {
  const request = schema.safeParse(input)
  if (!request.success) return 'invalid'

  try {
    const session = await getSession()
    if (!session) return 'signedOut'
    const result = await change({ ...request.data, userId: session.user.id })
    // Refreshing after a refusal could take away the page, and the message that says why.
    if (isChanged(result)) revalidatePath('/', 'layout')
    return result
  } catch (error) {
    console.error('Could not change a date', describeError(error))
    return 'failed'
  }
}

export async function openRoundAction(input: unknown): Promise<OpenRoundResult | Refused> {
  return runAsTeacher(openRoundSchema, input, openRound)
}

export async function changeSeatsAction(input: unknown): Promise<ChangeSeatsResult | Refused> {
  return runAsTeacher(changeSeatsSchema, input, changeSeats)
}

export async function cancelRoundAction(input: unknown): Promise<CancelRoundResult | Refused> {
  return runAsTeacher(cancelRoundSchema, input, async (request) => {
    const result = await cancelRound(request)
    if (result !== 'cancelled') return result

    try {
      const payments = await closeCancelledRounds({ roundId: request.roundId })
      // Many refunds take a while, and the teacher doesn't need to wait for them.
      after(() => finishPayments(payments))
    } catch (error) {
      // The date is closed. `retryRefunds` and each person's next visit do the rest.
      console.error('Could not finish cancelling a date', describeError(error))
    }
    return result
  })
}
