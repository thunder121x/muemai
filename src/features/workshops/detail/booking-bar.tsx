'use client'

import { useTranslations } from 'next-intl'
import { formatBaht } from '@/lib/format'
import { BookingLink } from './booking-link'
import { useBooking } from './booking-provider'

/** Stays at the bottom of small screens, where the panel scrolls away. */
export function BookingBar() {
  const t = useTranslations('workshop')
  const { round, people, totalSatang } = useBooking()
  if (!round) return null

  return (
    <div className="mm-glass fixed inset-x-4 bottom-[max(18px,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-xl items-center justify-between gap-3 py-2.5 pr-2.5 pl-6 lg:hidden">
      <p className="leading-[1.35]">
        <span className="block font-(family-name:--font-display) text-[22px] font-medium">
          {formatBaht(totalSatang)}
        </span>
        <span className="text-[15px]">
          {t('people', { count: people })} {round.day}
        </span>
      </p>
      <BookingLink />
    </div>
  )
}
