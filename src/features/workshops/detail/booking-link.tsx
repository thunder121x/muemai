'use client'

import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useBooking } from './booking-provider'

export function BookingLink({ className = '' }: { className?: string }) {
  const t = useTranslations('workshop')
  const { round, people } = useBooking()
  if (!round) return null

  return (
    <Link
      href={{ pathname: '/checkout', query: { round: round.id, people: String(people) } }}
      className={`mm-btn ${className}`}
    >
      {t('book')}
    </Link>
  )
}
