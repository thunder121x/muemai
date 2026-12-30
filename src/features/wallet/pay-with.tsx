'use client'

import { useTranslations } from 'next-intl'
import { TestCardNote } from '@/features/demo/test-card-note'
import { formatBaht } from '@/lib/format'
import { AmountPicker } from './amount-picker'
import type { Payment } from './use-payment'

/** Card or wallet, and adding what is missing in the wallet. */
export function PayWith({ payment }: { payment: Payment }) {
  const t = useTranslations('checkout')
  const { method, choose, balanceSatang, missingSatang, amounts, amount, chooseAmount } = payment
  const isTooShort = missingSatang > 0 && amounts.length === 0
  const options = [
    { name: 'card', title: t('payCard'), hint: t('payCardHint'), isOpen: true },
    {
      name: 'wallet',
      title: t('payWallet'),
      hint: t(isTooShort ? 'balanceTooShort' : 'balance', { amount: formatBaht(balanceSatang) }),
      isOpen: !isTooShort,
    },
  ] as const

  return (
    <section className="flex flex-col gap-3 rounded-(--radius-l) bg-surface p-4 md:p-6">
      <h2 className="title-s">{t('payWith')}</h2>
      <div role="group" aria-label={t('payWith')} className="flex flex-col gap-2">
        {options.map(({ name, title, hint, isOpen }) => (
          <button
            key={name}
            type="button"
            aria-pressed={method === name}
            disabled={!isOpen}
            onClick={() => choose(name)}
            className="mm-pick disabled:cursor-default disabled:border-dashed disabled:text-ink-muted"
          >
            <span className="flex-1">
              {title}
              <small>{hint}</small>
            </span>
          </button>
        ))}
      </div>
      {method === 'wallet' && missingSatang > 0 && (
        <>
          <p role="status" className="mm-note mm-note--warning">
            {t('missing', { amount: formatBaht(missingSatang) })}
          </p>
          <AmountPicker amounts={amounts} chosen={amount} choose={chooseAmount} />
        </>
      )}
      {(method === 'card' || missingSatang > 0) && <TestCardNote />}
    </section>
  )
}
