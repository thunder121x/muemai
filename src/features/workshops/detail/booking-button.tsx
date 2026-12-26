'use client'

import { useTranslations } from 'next-intl'
import { useBooking } from './booking-provider'

export function BookingButton({ className = '' }: { className?: string }) {
  const t = useTranslations('workshop')
  const { round, isBooking, book } = useBooking()

  return (
    <button
      type="button"
      onClick={book}
      disabled={isBooking || !round}
      className={`mm-btn ${className}`}
    >
      {isBooking ? t('booking') : t('book')}
    </button>
  )
}
