'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { getSession } from '@/features/auth/session'
import { bookingIdSchema } from '@/features/booking/schemas'
import { describeError } from '@/lib/describe-error'
import { cancelBooking, type CancelResult } from './cancel-booking'
import { moveBooking, moveSchema, type MoveResult } from './move-booking'
import { saveNote, saveNoteSchema } from './save-note'

const cancelSchema = z.object({
  bookingId: bookingIdSchema,
  expectedRefund: z.number().int().nonnegative(),
  toWallet: z.boolean().optional(),
})

/** The amount is only compared with the one worked out here. It never decides the refund. */
export async function cancelTicket(input: unknown): Promise<CancelResult | 'failed' | 'signedOut'> {
  const request = cancelSchema.safeParse(input)
  if (!request.success) return 'failed'

  const session = await getSession()
  if (!session) return 'signedOut'

  try {
    const result = await cancelBooking({ ...request.data, userId: session.user.id })
    revalidatePath('/', 'layout')
    return result
  } catch (error) {
    console.error('Could not cancel a booking', describeError(error))
    return 'failed'
  }
}

export async function sendNote(
  input: unknown,
): Promise<'saved' | 'closed' | 'failed' | 'signedOut'> {
  const request = saveNoteSchema.safeParse(input)
  if (!request.success) return 'failed'

  try {
    const session = await getSession()
    if (!session) return 'signedOut'
    const result = await saveNote({ ...request.data, userId: session.user.id })
    if (result === 'saved') revalidatePath('/', 'layout')
    return result
  } catch (error) {
    console.error('Could not save a note', describeError(error))
    return 'failed'
  }
}

export async function moveTicket(input: unknown): Promise<MoveResult | 'failed' | 'signedOut'> {
  const request = moveSchema.safeParse(input)
  if (!request.success) return 'failed'

  try {
    const session = await getSession()
    if (!session) return 'signedOut'
    const result = await moveBooking({ ...request.data, userId: session.user.id })
    revalidatePath('/', 'layout')
    return result
  } catch (error) {
    console.error('Could not move a booking', describeError(error))
    return 'failed'
  }
}
