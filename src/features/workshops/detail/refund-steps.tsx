'use client'

import { useTranslations } from 'next-intl'
import { useBooking } from './booking-provider'

export function RefundSteps() {
  const t = useTranslations('workshop')
  const { round } = useBooking()
  if (!round) return null

  return (
    <section>
      <h2 className="title-s mb-3 md:text-[26px] md:leading-[1.4]">{t('refundTitle')}</h2>
      <ol className="mm-steps max-w-[460px]">
        {round.refundSteps.map(({ stage, when, result, isCurrent }) => (
          <li key={stage} aria-current={isCurrent ? 'step' : undefined}>
            <span className="whitespace-nowrap">{when}</span>
            <b className="text-right text-balance whitespace-normal">{result}</b>
          </li>
        ))}
      </ol>
    </section>
  )
}
