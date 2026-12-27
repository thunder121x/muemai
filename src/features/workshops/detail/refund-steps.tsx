'use client'

import { useTranslations } from 'next-intl'
import { RefundStepList } from '../refund-step-list'
import { useBooking } from './booking-provider'

export function RefundSteps() {
  const t = useTranslations('workshop')
  const { round } = useBooking()
  if (!round) return null

  return (
    <section>
      <h2 className="title-s mb-3 md:text-[26px] md:leading-[1.4]">{t('refundTitle')}</h2>
      <RefundStepList steps={round.refundSteps} />
    </section>
  )
}
