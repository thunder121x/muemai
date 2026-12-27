import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { SiteHeader } from '@/components/layout/site-header'
import { TabBar } from '@/components/layout/tab-bar'
import { Icon, type IconName } from '@/components/ui/icon'
import { SignOutButton } from '@/features/auth/sign-out-button'
import { Link } from '@/i18n/navigation'

type Section = 'hand' | 'tickets' | 'profile'

const SECTIONS: readonly { name: Section; icon: IconName; href: string }[] = [
  { name: 'hand', icon: 'hand', href: '/hand' },
  { name: 'tickets', icon: 'ticket', href: '/tickets' },
  { name: 'profile', icon: 'person', href: '/account/profile' },
]

type AccountFrameProps = { title: string; current: Section; children: ReactNode }

/** One part of the account: a menu beside it on large screens, a way back on phones. */
export function AccountFrame({ title, current, children }: AccountFrameProps) {
  const t = useTranslations()
  const labels: Record<Section, string> = {
    hand: t('nav.hand'),
    tickets: t('tickets.title'),
    profile: t('account.profile'),
  }

  return (
    <>
      <div className="relative">
        <div className="mm-scene absolute inset-x-0 top-0 h-[190px] md:h-[380px]" />
        <div className="hidden md:block">
          <SiteHeader />
        </div>
        <main id="main" className="gutter relative pt-5 pb-[130px] md:pt-[34px] md:pb-20">
          <div className="mb-5 flex items-center gap-3 text-on-hero md:mb-7">
            <Link
              href="/account"
              aria-label={t('nav.back')}
              className="mm-glass mm-round flex-none md:hidden"
            >
              <Icon name="back" />
            </Link>
            <h1 className="title-m md:text-[clamp(32px,4.4vw,52px)] md:leading-[1.4]">{title}</h1>
          </div>
          <div className="md:grid md:grid-cols-[230px_minmax(0,1fr)] md:items-start md:gap-7">
            <nav
              aria-label={t('account.menu')}
              className="mm-glass mm-side rounded-[34px] max-md:hidden"
            >
              {SECTIONS.map(({ name, icon, href }) => (
                <Link key={name} href={href} aria-current={name === current ? 'page' : undefined}>
                  <Icon name={icon} />
                  {labels[name]}
                </Link>
              ))}
              <SignOutButton className="flex min-h-12 items-center gap-3 px-4 text-left">
                <Icon name="leave" />
              </SignOutButton>
            </nav>
            <div className="flex max-w-[820px] min-w-0 flex-col gap-4 md:gap-5">{children}</div>
          </div>
        </main>
      </div>
      <TabBar current="hand" />
    </>
  )
}
