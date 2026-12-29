import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { SideFrame } from '@/components/layout/side-frame'
import { TabBar } from '@/components/layout/tab-bar'
import { Icon } from '@/components/ui/icon'
import { SignOutButton } from '@/features/auth/sign-out-button'

type AccountFrameProps = { title: string; current: 'profile' | 'wallet'; children: ReactNode }

/** One part of the account. */
export function AccountFrame({ title, current, children }: AccountFrameProps) {
  const t = useTranslations()

  return (
    <SideFrame
      title={title}
      backHref="/account"
      menuLabel={t('account.menu')}
      links={[
        { href: '/hand', icon: 'hand', label: t('nav.hand') },
        { href: '/tickets', icon: 'ticket', label: t('tickets.title') },
        {
          href: '/account/wallet',
          icon: 'wallet',
          label: t('wallet.title'),
          isCurrent: current === 'wallet',
        },
        {
          href: '/account/profile',
          icon: 'person',
          label: t('account.profile'),
          isCurrent: current === 'profile',
        },
      ]}
      menuEnd={
        <SignOutButton className="flex min-h-12 items-center gap-3 px-4 text-left">
          <Icon name="leave" />
        </SignOutButton>
      }
      tabBar={<TabBar current="hand" />}
    >
      {children}
    </SideFrame>
  )
}
