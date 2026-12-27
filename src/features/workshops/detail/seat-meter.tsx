'use client'

import { useTranslations } from 'next-intl'
import { Meter } from '@/components/ui/meter'
import { useBooking } from './booking-provider'

export function SeatMeter() {
  const t = useTranslations('workshop')
  const { round } = useBooking()
  if (!round) return null

  const { capacity } = round
  const taken = capacity - round.seatsLeft

  return <Meter label={t('seatsTaken', { taken, capacity })} value={taken} max={capacity} />
}
