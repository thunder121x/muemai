import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { findOwnBooking } from '@/features/payment/find-booking'
import { canMove } from '@/features/tickets/can-move'
import { MoveScreen } from '@/features/tickets/move-screen'
import { getWorkshop } from '@/features/workshops/queries'
import { redirect } from '@/i18n/navigation'

type MovePageProps = PageProps<'/[locale]/tickets/[id]/move'>

/** Far more than one class has open. */
const MAX_DATES = 100

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('move')
  return { title: t('title'), robots: { index: false } }
}

export default async function MovePage({ params }: MovePageProps) {
  const [locale, booking] = await Promise.all([
    getLocale(),
    params.then(({ id }) => findOwnBooking(id, (ownId) => `/tickets/${ownId}/move`)),
  ])
  const now = new Date()
  const { id, status, isClassCancelled, roundId, workshop } = booking
  if (status !== 'confirmed' || isClassCancelled || !canMove(booking, now)) {
    return redirect({ href: `/tickets/${id}`, locale })
  }

  const found = await getWorkshop(workshop.slug, locale, { now, roundLimit: MAX_DATES })
  const rounds = (found?.rounds ?? []).filter((round) => round.id !== roundId)
  return <MoveScreen booking={booking} rounds={rounds} now={now} />
}
