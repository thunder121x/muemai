'use server'

import { revalidatePath } from 'next/cache'
import { getLocale } from 'next-intl/server'
import { env } from '@/env'
import { getSession } from '@/features/auth/session'
import { bookingIdSchema } from '@/features/booking/schemas'
import { getPathname } from '@/i18n/navigation'
import { describeError } from '@/lib/describe-error'
import { transferTokenSchema } from './schemas'
import { acceptTransfer, createTransfer, revokeTransfer } from './transfer'

/** gone: a friend has the ticket already, it was cancelled, or the class has started. */
type Gone = { status: 'gone' }
type Failed = { status: 'failed' }

export async function createTransferLink(
  bookingId: unknown,
): Promise<{ status: 'created'; url: string } | Gone | Failed> {
  const id = bookingIdSchema.safeParse(bookingId)
  const [session, locale] = await Promise.all([getSession(), getLocale()])
  if (!id.success || !session) return { status: 'failed' }

  try {
    const token = await createTransfer({ bookingId: id.data, userId: session.user.id })
    if (!token) return { status: 'gone' }
    const path = getPathname({ href: `/tickets/accept/${token}`, locale })
    return { status: 'created', url: new URL(path, env.BETTER_AUTH_URL).href }
  } catch (error) {
    console.error('Could not create a transfer link', describeError(error))
    return { status: 'failed' }
  }
}

export async function revokeTransferLink(
  bookingId: unknown,
): Promise<{ status: 'withdrawn' } | Gone | Failed> {
  const id = bookingIdSchema.safeParse(bookingId)
  const session = await getSession()
  if (!id.success || !session) return { status: 'failed' }

  try {
    const isWithdrawn = await revokeTransfer({ bookingId: id.data, userId: session.user.id })
    return { status: isWithdrawn ? 'withdrawn' : 'gone' }
  } catch (error) {
    console.error('Could not withdraw a transfer link', describeError(error))
    return { status: 'failed' }
  }
}

type AcceptTicketResult = Awaited<ReturnType<typeof acceptTransfer>> | Failed

export async function acceptTicket(token: unknown): Promise<AcceptTicketResult> {
  const parsed = transferTokenSchema.safeParse(token)
  if (!parsed.success) return { status: 'invalid' }

  const session = await getSession()
  if (!session) return { status: 'failed' }

  try {
    const result = await acceptTransfer({ token: parsed.data, userId: session.user.id })
    revalidatePath('/', 'layout')
    return result
  } catch (error) {
    console.error('Could not accept a ticket', describeError(error))
    return { status: 'failed' }
  }
}
