import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { getSession } from '@/features/auth/session'
import { getBalance } from '@/features/wallet/entries'
import { getWalletEntries } from '@/features/wallet/queries'
import { settleOwnTopUps } from '@/features/wallet/settle-top-up'
import { WalletScreen } from '@/features/wallet/wallet-screen'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('wallet')
  return { title: t('title'), robots: { index: false } }
}

export default async function WalletPage() {
  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return redirect({ href: withNext('/login', '/account/wallet'), locale })

  const userId = session.user.id
  await settleOwnTopUps(userId)
  const [balanceSatang, entries] = await Promise.all([
    getBalance(userId),
    getWalletEntries(userId, locale),
  ])
  return <WalletScreen balanceSatang={balanceSatang} entries={entries} />
}
