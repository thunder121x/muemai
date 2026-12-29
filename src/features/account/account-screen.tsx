import { useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { TabBar } from '@/components/layout/tab-bar'
import { Icon, type IconName } from '@/components/ui/icon'
import { SignOutButton } from '@/features/auth/sign-out-button'
import { MiniHand } from '@/features/hand/mini-hand'
import type { Craft } from '@/features/workshops/crafts'
import { Link } from '@/i18n/navigation'
import { formatBaht } from '@/lib/format'

const HAND_SIZE = 170

type AccountScreenProps = {
  fullName: string
  email: string
  crafts: readonly Craft[]
  waitingClasses: number
  balanceSatang: number
  /** Only for teachers. */
  ownHouse?: string
  isAdmin?: boolean
}

export function AccountScreen(props: AccountScreenProps) {
  const { fullName, email, crafts, waitingClasses, balanceSatang, ownHouse, isAdmin } = props
  const t = useTranslations()

  return (
    <>
      <div className="relative">
        <div className="mm-scene absolute inset-x-0 top-0 h-[250px] md:h-[330px]" />
        <SiteHeader />
        <main id="main" className="gutter relative pt-4 pb-[130px] md:pt-9 md:pb-20">
          <div className="mx-auto max-w-[620px]">
            <div className="flex min-h-[150px] items-center justify-between gap-3 text-on-hero">
              <div className="min-w-0">
                <h1 className="title-l wrap-anywhere">
                  <span className="sr-only">{t('account.title')}: </span>
                  {fullName}
                </h1>
                <p className="truncate">{email}</p>
              </div>
              <MiniHand crafts={crafts} size={HAND_SIZE} className="-mr-2 -mb-6 flex-none" />
            </div>
            <div className="relative flex flex-col gap-2.5">
              <Row
                href="/tickets"
                icon="ticket"
                title={t('tickets.title')}
                hint={
                  waitingClasses > 0
                    ? t('tickets.waiting', { count: waitingClasses })
                    : t('account.noTickets')
                }
              />
              <Row
                href="/account/wallet"
                icon="wallet"
                title={t('wallet.title')}
                hint={t('checkout.balance', { amount: formatBaht(balanceSatang) })}
              />
              <Row
                href="/account/profile"
                icon="person"
                title={t('account.profile')}
                hint={t('account.profileHint')}
              />
              {ownHouse && (
                <Row
                  href="/teach"
                  icon="home"
                  title={t('account.teach')}
                  hint={t('account.teachHint', { house: ownHouse })}
                />
              )}
              {isAdmin && (
                <Row
                  href="/admin/classes"
                  icon="check"
                  title={t('admin.title')}
                  hint={t('admin.hint')}
                />
              )}
              <SignOutButton className="mm-row w-full text-left">
                <RowIcon name="leave" />
              </SignOutButton>
            </div>
          </div>
        </main>
      </div>
      <TabBar current="hand" />
    </>
  )
}

type RowProps = { href: string; icon: IconName; title: string; hint: string }

function Row({ href, icon, title, hint }: RowProps) {
  return (
    <Link href={href} className="mm-row">
      <RowIcon name={icon} />
      <span className="mm-row__main">
        {title}
        <small>{hint}</small>
      </span>
      <Icon name="next" size={20} />
    </Link>
  )
}

function RowIcon({ name }: { name: IconName }) {
  return (
    <span className="flex-none text-on-primary-soft">
      <Icon name={name} size={24} />
    </span>
  )
}
