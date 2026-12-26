'use client'

import { useTranslations } from 'next-intl'
import { useBooking } from './booking-provider'

export function SeatMeter() {
  const t = useTranslations('workshop')
  const { round } = useBooking()
  if (!round) return null

  const { capacity } = round
  const taken = capacity - round.seatsLeft
  const label = t('seatsTaken', { taken, capacity })

  return (
    <div className="mm-meter">
      <span>{label}</span>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={capacity}
        aria-valuenow={taken}
      >
        <i style={{ width: `${(taken / capacity) * 100}%` }} />
      </div>
    </div>
  )
}
