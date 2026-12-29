import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { AccountScreen } from '@/features/account/account-screen'
import { getIsAdmin } from '@/features/admin/admins'
import { getProfile } from '@/features/account/profile'
import { getSession } from '@/features/auth/session'
import { getStains } from '@/features/hand/queries'
import { getOwnHouse } from '@/features/teach/queries'
import { getTickets } from '@/features/tickets/queries'
import { getBalance } from '@/features/wallet/entries'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('account')
  return { title: t('title'), robots: { index: false } }
}

export default async function AccountPage() {
  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return redirect({ href: withNext('/login', '/account'), locale })

  const { id } = session.user
  const now = new Date()
  const [profile, stains, tickets, house, isAdmin, balanceSatang] = await Promise.all([
    getProfile(id),
    getStains(id, locale, now),
    getTickets(id, locale, now),
    getOwnHouse(id, locale),
    getIsAdmin(id),
    getBalance(id),
  ])
  return (
    <AccountScreen
      fullName={`${profile.firstName} ${profile.lastName}`}
      email={profile.email}
      crafts={stains.map(({ craft }) => craft)}
      waitingClasses={tickets.upcoming.length}
      balanceSatang={balanceSatang}
      ownHouse={house?.name}
      isAdmin={isAdmin}
    />
  )
}
