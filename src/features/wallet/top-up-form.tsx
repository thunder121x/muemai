'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { FormError } from '@/features/auth/form-error'
import { useErrorText } from '@/features/auth/use-error-text'
import { TestCardNote } from '@/features/demo/test-card-note'
import { useRouter } from '@/i18n/navigation'
import { formatBaht } from '@/lib/format'
import { withNext } from '@/lib/safe-redirect'
import { topUpWallet } from './actions'
import { AmountPicker } from './amount-picker'
import { TOP_UP_AMOUNTS, type TopUpAmount } from './amounts'
import { TOP_UP_ERRORS } from './top-up-errors'

export function TopUpForm() {
  const t = useTranslations('wallet')
  const errorText = useErrorText()
  const router = useRouter()
  const [amountSatang, setAmount] = useState<TopUpAmount>(TOP_UP_AMOUNTS[2])
  const [error, setError] = useState<string>()
  const [isPending, startTransition] = useTransition()

  const topUp = () =>
    startTransition(async () => {
      setError(undefined)
      const result = await topUpWallet({ amountSatang }).catch((cause: unknown) => {
        console.error('Could not reach the server', cause)
        return { status: 'failed' as const }
      })
      // Stripe's page is another site, so this is not a move inside the app.
      if (result.status === 'pay') return window.location.assign(result.url)
      if (result.status === 'signedOut') return router.push(withNext('/login', '/account/wallet'))
      setError(TOP_UP_ERRORS[result.status])
    })

  return (
    <section className="flex flex-col gap-4 rounded-(--radius-xl) bg-surface p-5 md:p-7">
      <h2 className="title-s md:title-m">{t('howMuch')}</h2>
      <AmountPicker amounts={TOP_UP_AMOUNTS} chosen={amountSatang} choose={setAmount} />
      <p className="text-base">{t('rules')}</p>
      <TestCardNote />
      <FormError message={errorText(error ? { message: error } : undefined)} />
      <button type="button" onClick={topUp} disabled={isPending} className="mm-btn">
        {isPending ? t('opening') : t('topUp', { amount: formatBaht(amountSatang) })}
      </button>
    </section>
  )
}
