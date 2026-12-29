import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { SideFrame, type SideLink } from '@/components/layout/side-frame'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'

type Section = 'today' | 'rounds' | 'income' | 'house'

type TeachFrameProps = {
  title: string
  lead?: string
  art?: string
  /** Phones only. */
  backHref?: string
  current: Section
  children: ReactNode
}

/** A page for teachers, with their own menu. */
export function TeachFrame({ title, lead, art, backHref, current, children }: TeachFrameProps) {
  const t = useTranslations('teach')
  const links: readonly SideLink[] = [
    { href: '/teach', icon: 'home', label: t('tabToday'), isCurrent: current === 'today' },
    {
      href: '/teach/rounds',
      icon: 'calendar',
      label: t('tabRounds'),
      isCurrent: current === 'rounds',
    },
    {
      href: '/teach/income',
      icon: 'wallet',
      label: t('tabIncome'),
      isCurrent: current === 'income',
    },
    { href: '/teach/house', icon: 'hand', label: t('tabHouse'), isCurrent: current === 'house' },
  ]

  return (
    <SideFrame
      title={title}
      lead={lead}
      art={art}
      backHref={backHref ?? (current === 'today' ? '/account' : undefined)}
      menuLabel={t('menu')}
      links={[...links, { href: '/account', icon: 'leave', label: t('toLearning') }]}
      tabBar={
        <nav
          aria-label={t('menu')}
          className="mm-glass mm-tabbar fixed inset-x-4 bottom-[max(18px,env(safe-area-inset-bottom))] z-20 md:hidden"
        >
          {links.map(({ href, icon, label, isCurrent }) => (
            <Link
              key={href}
              href={href}
              className="mm-tab"
              aria-current={isCurrent ? 'page' : undefined}
            >
              <Icon name={icon} />
              {label}
            </Link>
          ))}
        </nav>
      }
    >
      {children}
    </SideFrame>
  )
}
