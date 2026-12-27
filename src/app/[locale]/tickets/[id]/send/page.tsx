import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { findOwnBooking } from '@/features/payment/find-booking'
import { SendScreen } from '@/features/tickets/send-screen'
import { redirect } from '@/i18n/navigation'

type SendPageProps = { params: Promise<{ id: string }> }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('send')
  return { title: t('title'), robots: { index: false } }
}

export default async function SendPage({ params }: SendPageProps) {
  const booking = await findOwnBooking((await params).id, (id) => `/tickets/${id}/send`)
  if (booking.status !== 'confirmed' || booking.startsAt <= new Date()) {
    return redirect({ href: '/tickets', locale: await getLocale() })
  }
  return <SendScreen booking={booking} />
}
