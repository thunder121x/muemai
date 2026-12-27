import Image from 'next/image'
import { getTranslations } from 'next-intl/server'
import { getSession } from '@/features/auth/session'
import { SessionRefresh } from '@/features/auth/session-refresh'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'
import { LocaleSwitch } from './locale-switch'

const LOGO_SIZE = 41

/** A plain row on phones, a floating glass bar from tablet size up. */
export async function SiteHeader() {
  const [t, session] = await Promise.all([getTranslations('nav'), getSession()])

  return (
    <nav aria-label={t('label')} className="gutter relative z-10 pt-5">
      {session && <SessionRefresh />}
      <div className="mm-glass hidden min-h-[60px] items-center justify-between gap-6 py-2 pr-2.5 pl-[22px] md:flex">
        <Brand name={t('brand')} />
        <div className="flex min-w-0 items-center gap-6 font-semibold">
          <Link href="/workshops" className="py-2.5 whitespace-nowrap">
            {t('workshops')}
          </Link>
          <Link href="/about" className="py-2.5 whitespace-nowrap max-lg:hidden">
            {t('about')}
          </Link>
          {session && (
            <Link href="/tickets" className="py-2.5 whitespace-nowrap">
              {t('tickets')}
            </Link>
          )}
          <LocaleSwitch />
          {session ? (
            <>
              <AccountLink label={t('account')} />
              <Link href="/hand" className="mm-btn mm-btn--soft mm-btn--s min-w-0">
                <span className="max-w-48 truncate">
                  {t('handOf', { name: session.user.name })}
                </span>
              </Link>
            </>
          ) : (
            <Link href="/login" className="mm-btn mm-btn--s">
              {t('signIn')}
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 md:hidden">
        <Brand name={t('brand')} />
        <div className="flex items-center gap-3">
          <LocaleSwitch />
          {session ? (
            <AccountLink label={t('account')} />
          ) : (
            <Link href="/login" className="inline-flex min-h-11 items-center font-semibold">
              {t('signIn')}
            </Link>
          )}
        </div>
      </div>
    </nav>
  )
}

function AccountLink({ label }: { label: string }) {
  return (
    <Link
      href="/account"
      aria-label={label}
      className="inline-flex size-11 flex-none items-center justify-center rounded-full"
    >
      <Icon name="person" size={24} />
    </Link>
  )
}

function Brand({ name }: { name: string }) {
  return (
    <Link href="/" className="title-s flex min-h-11 flex-none items-center gap-2 md:text-2xl">
      <Image
        src="/brand/logo.png"
        alt=""
        width={LOGO_SIZE}
        height={LOGO_SIZE}
        className="-my-1.5"
      />
      {name}
    </Link>
  )
}
