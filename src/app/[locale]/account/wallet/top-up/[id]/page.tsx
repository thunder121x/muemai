import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { getSession } from '@/features/auth/session'
import { getBalance } from '@/features/wallet/entries'
import { loadTopUp } from '@/features/wallet/load-top-up'
import { TopUpScreen } from '@/features/wallet/top-up-screen'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

type TopUpPageProps = PageProps<'/[locale]/account/wallet/top-up/[id]'>

/** Only the person who started it gets past this. */
async function findOwnTopUp(params: TopUpPageProps['params']) {
  const id = z.uuid().safeParse((await params).id)
  if (!id.success) notFound()

  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) {
    return redirect({ href: withNext('/login', `/account/wallet/top-up/${id.data}`), locale })
  }
  const topUp = await loadTopUp(id.data, session.user.id)
  if (!topUp) notFound()
  return { ...topUp, userId: session.user.id }
}

export async function generateMetadata({ params }: TopUpPageProps): Promise<Metadata> {
  const [{ state }, t] = await Promise.all([findOwnTopUp(params), getTranslations('wallet')])
  return { title: t(`${state}Title`), robots: { index: false } }
}

export default async function TopUpPage({ params }: TopUpPageProps) {
  const { id, state, bookingId, userId } = await findOwnTopUp(params)
  // Read after the top-up was checked, so it is part of the balance.
  const balanceSatang = await getBalance(userId)
  return (
    <TopUpScreen topUpId={id} state={state} bookingId={bookingId} balanceSatang={balanceSatang} />
  )
}
