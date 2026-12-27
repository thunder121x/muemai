import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { findOwnBooking } from '@/features/payment/find-booking'
import { CancelScreen } from '@/features/tickets/cancel-screen'
import { CancelledScreen } from '@/features/tickets/cancelled-screen'
import { redirect } from '@/i18n/navigation'

type CancelPageProps = { params: Promise<{ id: string }> }

const findBooking = async (params: CancelPageProps['params']) =>
  findOwnBooking((await params).id, (id) => `/tickets/${id}/cancel`)

export async function generateMetadata({ params }: CancelPageProps): Promise<Metadata> {
  const [booking, t] = await Promise.all([findBooking(params), getTranslations('cancel')])
  const title = booking.status === 'cancelled' ? t('doneTitle') : t('title')
  return { title, robots: { index: false } }
}

export default async function CancelPage({ params }: CancelPageProps) {
  const booking = await findBooking(params)
  if (booking.status === 'cancelled') return <CancelledScreen booking={booking} />

  const now = new Date()
  if (booking.status !== 'confirmed' || booking.startsAt <= now) {
    return redirect({ href: '/tickets', locale: await getLocale() })
  }
  return <CancelScreen booking={booking} now={now} />
}
