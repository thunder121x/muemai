'use client'

import { useTranslations } from 'next-intl'
import { formatBaht } from '@/lib/format'
import type { TopUpAmount } from './amounts'

type AmountPickerProps = {
  amounts: readonly TopUpAmount[]
  chosen?: TopUpAmount
  choose: (amount: TopUpAmount) => void
}

export function AmountPicker({ amounts, chosen, choose }: AmountPickerProps) {
  const t = useTranslations('wallet')

  return (
    <div
      role="group"
      aria-label={t('howMuch')}
      className="grid grid-cols-3 gap-2.5 md:grid-cols-[repeat(auto-fit,minmax(110px,1fr))]"
    >
      {amounts.map((amount) => (
        <button
          key={amount}
          type="button"
          aria-pressed={amount === chosen}
          onClick={() => choose(amount)}
          className="mm-choice"
        >
          {formatBaht(amount)}
        </button>
      ))}
    </div>
  )
}
