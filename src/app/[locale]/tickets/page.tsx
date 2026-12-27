import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { getSession } from '@/features/auth/session'
import { retryRefunds, settleOwnPayment } from '@/features/payment/unfinished'
import { getOwnHouse } from '@/features/teach/queries'
import { getTickets } from '@/features/tickets/queries'
import { TicketsScreen } from '@/features/tickets/tickets-screen'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('tickets')
  return { title: t('title'), robots: { index: false } }
}

export default async function TicketsPage() {
  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return redirect({ href: withNext('/login', '/tickets'), locale })

  // Someone may come here right after paying, before Stripe's message arrives, or to look
  // for a refund that could not be sent before.
  await Promise.all([settleOwnPayment(session.user.id), retryRefunds(session.user.id)])
  const now = new Date()
  const [tickets, house] = await Promise.all([
    getTickets(session.user.id, locale, now),
    getOwnHouse(session.user.id, locale),
  ])
  return <TicketsScreen {...tickets} now={now} ownHouse={house?.name} />
}
