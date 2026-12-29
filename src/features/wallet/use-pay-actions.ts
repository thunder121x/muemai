'use client'

import { payForBooking } from '@/features/payment/actions'
import { useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { payWithWallet, topUpWallet } from './actions'
import type { TopUpAmount } from './amounts'
import { TOP_UP_ERRORS } from './top-up-errors'

function connectionLost(error: unknown) {
  console.error('Could not reach the server', error)
  return 'failed' as const
}

/** The ways to pay for a booking. Each returns a key from `errors` if it did not work. */
export function usePayActions(bookingId: string) {
  const router = useRouter()
  const logIn = () => router.push(withNext('/login', `/checkout/${bookingId}`))

  async function payByCard() {
    const result = await payForBooking(bookingId).catch(connectionLost)
    if (result === 'failed' || result.status === 'failed') return 'payFailed'
    // Stripe's page is another site, so this is not a move inside the app.
    if (result.status === 'pay') return window.location.assign(result.url)
    if (result.status === 'signedOut') return logIn()
    if (result.status === 'unavailable') return 'payUnavailable'
    // Already paid, or out of time. The page itself explains which.
    router.refresh()
  }

  async function payByWallet() {
    const result = await payWithWallet(bookingId).catch(connectionLost)
    if (result === 'failed' || result === 'changed') return 'walletFailed'
    if (result === 'signedOut') return logIn()
    router.refresh()
    if (result === 'short') return 'walletShort'
  }

  async function addMoney(amountSatang: TopUpAmount) {
    const result = await topUpWallet({ amountSatang, bookingId }).catch(connectionLost)
    if (result === 'failed') return TOP_UP_ERRORS.failed
    if (result.status === 'pay') return window.location.assign(result.url)
    if (result.status === 'signedOut') return logIn()
    if (result.status === 'expired') return router.refresh()
    return TOP_UP_ERRORS[result.status]
  }

  return { payByCard, payByWallet, addMoney }
}
