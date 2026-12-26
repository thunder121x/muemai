'use client'

import { useTranslations } from 'next-intl'
import { formatBaht } from '@/lib/format'
import { BookingButton } from './booking-button'
import { useBooking } from './booking-provider'

/** Stays at the bottom of small screens, where the panel scrolls away. */
export function BookingBar() {
  const t = useTranslations('workshop')
  const { round, hasOpenRounds, people, totalSatang, problem } = useBooking()
  if (!hasOpenRounds) return null

  return (
    <div className="fixed inset-x-4 bottom-[max(18px,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-xl flex-col gap-2 lg:hidden">
      {problem && (
        <p role="alert" className="mm-note mm-note--danger">
          {problem}
        </p>
      )}
      <div className="mm-glass flex items-center justify-between gap-3 py-2.5 pr-2.5 pl-6">
        {round ? (
          <p className="leading-[1.35]">
            <span className="block font-(family-name:--font-display) text-[22px] font-medium">
              {formatBaht(totalSatang)}
            </span>
            <span className="text-[15px]">
              {t('people', { count: people })} {round.day}
            </span>
          </p>
        ) : (
          <p className="label">{t('whichDay')}</p>
        )}
        <BookingButton />
      </div>
    </div>
  )
}
