import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { AccountFrame } from '@/features/account/account-frame'
import { CRAFT_ART } from '@/features/workshops/crafts'
import { formatBaht, formatDay } from '@/lib/format'
import { MAX_ENTRIES, type WalletEntry } from './queries'
import { TopUpForm } from './top-up-form'

type WalletScreenProps = { balanceSatang: number; entries: readonly WalletEntry[] }

export function WalletScreen({ balanceSatang, entries }: WalletScreenProps) {
  const t = useTranslations('wallet')

  return (
    <AccountFrame title={t('title')} current="wallet">
      <section className="mm-glass mm-glass--panel relative flex min-h-[150px] flex-col justify-center px-5 py-6 md:min-h-[190px] md:px-9">
        <Image
          src="/brand/art/wallet.png"
          alt=""
          width={240}
          height={240}
          preload
          className="absolute -top-8 right-1 size-[150px] object-contain md:-top-11 md:right-7 md:size-60"
        />
        <h2 className="label">{t('balance')}</h2>
        <p className="relative font-(family-name:--font-display) text-[44px] leading-[1.3] font-medium md:text-[60px]">
          {formatBaht(balanceSatang)}
        </p>
      </section>
      <TopUpForm />
      <section className="flex flex-col gap-2.5">
        <h2 className="title-m mt-2">{t('history')}</h2>
        {entries.length === 0 && <p className="mm-note">{t('noHistory')}</p>}
        {entries.length > 0 && (
          <ul className="flex flex-col gap-2.5">
            {entries.map((entry) => (
              <Entry key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
        {entries.length === MAX_ENTRIES && (
          <p className="text-base">{t('latest', { count: MAX_ENTRIES })}</p>
        )}
      </section>
    </AccountFrame>
  )
}

function Entry({ entry }: { entry: WalletEntry }) {
  const t = useTranslations('wallet')
  const locale = useLocale()
  const { kind, title, craft, amountSatang, createdAt } = entry
  const isIn = amountSatang > 0
  const day = formatDay(createdAt, locale)

  return (
    <li className="mm-row">
      <Image
        src={craft ? CRAFT_ART[craft] : '/brand/art/coin.png'}
        alt=""
        width={56}
        height={56}
        className="object-contain"
      />
      <span className="mm-row__main wrap-anywhere">
        {title ?? t('added')}
        <small>{kind === 'refund' ? t('refundOn', { day }) : day}</small>
      </span>
      <span className={`title-s whitespace-nowrap ${isIn ? 'text-(--success)' : ''}`}>
        {isIn ? '+' : '−'}
        {formatBaht(Math.abs(amountSatang))}
      </span>
    </li>
  )
}
