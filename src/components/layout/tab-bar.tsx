import { getTranslations } from 'next-intl/server'
import { Icon, type IconName } from '@/components/ui/icon'
import { getSession } from '@/features/auth/session'
import { Link } from '@/i18n/navigation'

type TabName = 'home' | 'search' | 'tickets' | 'hand'

const TABS: readonly { name: TabName; icon: IconName; href: string; isPrivate?: boolean }[] = [
  { name: 'home', icon: 'home', href: '/' },
  { name: 'search', icon: 'search', href: '/workshops' },
  { name: 'tickets', icon: 'ticket', href: '/tickets', isPrivate: true },
  { name: 'hand', icon: 'hand', href: '/hand', isPrivate: true },
]

/** Phones only. Larger screens use the links in SiteHeader. */
export async function TabBar({ current }: { current?: TabName }) {
  const [t, session] = await Promise.all([getTranslations('nav'), getSession()])

  return (
    <nav
      aria-label={t('tabs')}
      className="mm-glass mm-tabbar fixed inset-x-4 bottom-[max(18px,env(safe-area-inset-bottom))] z-20 md:hidden"
    >
      {TABS.map(({ name, icon, href, isPrivate }) => (
        <Link
          key={name}
          href={isPrivate && !session ? { pathname: '/login', query: { next: href } } : href}
          className="mm-tab"
          aria-current={name === current ? 'page' : undefined}
        >
          <Icon name={icon} />
          {t(name)}
        </Link>
      ))}
    </nav>
  )
}
