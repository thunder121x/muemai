'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { formatBaht } from '@/lib/format'
import { getAmountsFor, type TopUpAmount } from './amounts'
import { usePayActions } from './use-pay-actions'

type PaymentOptions = {
  bookingId: string
  totalSatang: number
  balanceSatang: number
  /** They come back from adding money, to pay with it. */
  isWalletFirst: boolean
}

/** How someone pays for a booking. `pay` returns a key from `errors` if it did not work. */
export function usePayment(options: PaymentOptions) {
  const { bookingId, totalSatang, balanceSatang, isWalletFirst } = options
  const t = useTranslations('checkout')
  const { payByCard, payByWallet, addMoney } = usePayActions(bookingId)
  const missingSatang = Math.max(0, totalSatang - balanceSatang)
  const amounts = getAmountsFor(missingSatang)
  const canUseWallet = amounts.length > 0
  const [method, choose] = useState<'card' | 'wallet'>(
    canUseWallet && (isWalletFirst || missingSatang === 0) ? 'wallet' : 'card',
  )
  const [chosenAmount, chooseAmount] = useState<TopUpAmount>()
  const amount = amounts.find((other) => other === chosenAmount) ?? amounts[0]
  const isShort = method === 'wallet' && missingSatang > 0 && amount !== undefined
  const getLabel = () => {
    if (method === 'card') return t('submit')
    return isShort
      ? t('topUp', { amount: formatBaht(amount) })
      : t('payNow', { amount: formatBaht(totalSatang) })
  }
  const pay = (): Promise<string | void> => {
    if (method === 'card') return payByCard()
    return isShort ? addMoney(amount) : payByWallet()
  }
  const state = { method, balanceSatang, missingSatang, amounts, amount }
  return { ...state, choose, chooseAmount, pay, label: getLabel() }
}

export type Payment = ReturnType<typeof usePayment>
