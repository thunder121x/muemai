import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { env } from '@/env'
import { findOwnBooking } from '@/features/payment/find-booking'
import { getOldestEnd } from '@/features/teach/check-in-window'
import { TicketScreen } from '@/features/tickets/ticket-screen'
import { redirect } from '@/i18n/navigation'

type TicketPageProps = PageProps<'/[locale]/tickets/[id]'>

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('ticket')
  return { title: t('title'), robots: { index: false } }
}

export default async function TicketPage({ params }: TicketPageProps) {
  const booking = await findOwnBooking((await params).id, (id) => `/tickets/${id}`)
  // That page says what happened to a booking that is not, or no longer, a ticket.
  if (booking.status !== 'confirmed' || booking.isClassCancelled) {
    return redirect({ href: `/checkout/${booking.id}`, locale: await getLocale() })
  }

  const now = new Date()
  // Only the teacher of this class can use the link, after logging in.
  const checkInUrl = new URL(`/teach/${booking.roundId}?booking=${booking.id}`, env.BETTER_AUTH_URL)
  return (
    <TicketScreen
      booking={booking}
      checkInUrl={booking.endsAt > getOldestEnd(now) ? checkInUrl.href : undefined}
      now={now}
    />
  )
}
