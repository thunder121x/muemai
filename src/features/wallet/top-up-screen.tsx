import { useTranslations } from 'next-intl'
import { MessageScreen } from '@/components/layout/message-screen'
import { Link } from '@/i18n/navigation'
import { formatBaht } from '@/lib/format'

type TopUpScreenProps = {
  topUpId: string
  state: 'added' | 'open' | 'closed'
  balanceSatang: number
  /** The booking they were paying for, while its seats are still theirs. */
  bookingId?: string
}

const ART = { added: 'wallet', open: 'coin', closed: 'hand-plasters' } as const

/** Where Stripe's page leads back to after adding money. */
export function TopUpScreen({ topUpId, state, balanceSatang, bookingId }: TopUpScreenProps) {
  const t = useTranslations('wallet')
  const next = {
    added: { label: t('continue'), href: bookingId && `/checkout/${bookingId}?pay=wallet` },
    open: { label: t('lookAgain'), href: `/account/wallet/top-up/${topUpId}` },
    closed: {
      label: t('tryAgain'),
      href: bookingId ? `/checkout/${bookingId}?pay=wallet` : '/account/wallet',
    },
  }[state]

  return (
    <MessageScreen
      art={`/brand/art/${ART[state]}.png`}
      title={t(`${state}Title`)}
      body={t(`${state}Body`, { amount: formatBaht(balanceSatang) })}
      action={
        <div className="flex flex-col gap-2.5 md:flex-row">
          {next.href && (
            <Link href={next.href} className="mm-btn">
              {next.label}
            </Link>
          )}
          {next.href !== '/account/wallet' && (
            <Link href="/account/wallet" className={next.href ? 'mm-btn mm-btn--soft' : 'mm-btn'}>
              {t('see')}
            </Link>
          )}
        </div>
      }
    />
  )
}
