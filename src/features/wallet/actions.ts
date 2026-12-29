'use server'

import { revalidatePath } from 'next/cache'
import { getLocale, getTranslations } from 'next-intl/server'
import { getSession } from '@/features/auth/session'
import { bookingIdSchema } from '@/features/booking/schemas'
import { describeError } from '@/lib/describe-error'
import { payFromWallet, type WalletPaymentResult } from './pay-from-wallet'
import { startTopUp, topUpSchema, type StartTopUpResult } from './start-top-up'

/** Only takes the booking. What it costs, and what is in the wallet, come from the database. */
export async function payWithWallet(
  bookingId: unknown,
): Promise<WalletPaymentResult | 'failed' | 'signedOut'> {
  const id = bookingIdSchema.safeParse(bookingId)
  if (!id.success) return 'failed'

  try {
    const session = await getSession()
    if (!session) return 'signedOut'
    const result = await payFromWallet({ bookingId: id.data, userId: session.user.id })
    revalidatePath('/', 'layout')
    return result
  } catch (error) {
    console.error('Could not pay from a wallet', describeError(error))
    return 'failed'
  }
}

export type TopUpResult = StartTopUpResult | { status: 'failed' | 'signedOut' }

export async function topUpWallet(input: unknown): Promise<TopUpResult> {
  const request = topUpSchema.safeParse(input)
  if (!request.success) return { status: 'failed' }

  try {
    const [locale, session, t] = await Promise.all([
      getLocale(),
      getSession(),
      getTranslations('wallet'),
    ])
    if (!session) return { status: 'signedOut' }
    const { id: userId, email } = session.user
    return await startTopUp({ ...request.data, userId, email, locale, itemName: t('itemName') })
  } catch (error) {
    console.error('Could not start a top-up', describeError(error))
    return { status: 'failed' }
  }
}
