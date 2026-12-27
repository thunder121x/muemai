import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { PanelScreen } from '@/features/tickets/panel-screen'
import { formatBaht, formatRoundStart } from '@/lib/format'
import { CancelRoundForm } from './cancel-round-form'
import type { ComingRound } from './queries'

const ART_SIZE = 210

export function CancelRoundScreen({ round }: { round: ComingRound }) {
  const t = useTranslations('rounds')
  const locale = useLocale()
  const { id, title, startsAt, people, paidSatang } = round
  const day = formatRoundStart(startsAt, locale)

  return (
    <PanelScreen title={t('cancelTitle')} backHref="/teach/rounds">
      <Image
        src="/brand/art/hand-plasters.png"
        alt=""
        width={ART_SIZE}
        height={ART_SIZE}
        className="mx-auto -mt-4 -mb-11 block"
      />
      <section className="mm-glass mm-glass--panel flex flex-col gap-3.5 px-5 py-6">
        <div>
          <h2 className="title-m">
            {people > 0 ? t('bookedOn', { day, count: people }) : t('emptyOn', { day })}
          </h2>
          <p className="wrap-anywhere">{title}</p>
          <p className="mt-0.5">{people > 0 ? t('refundsAll') : t('nobodyBooked')}</p>
        </div>
        {people > 0 && (
          <p className="flex items-baseline justify-between gap-3">
            <span className="label">{t('refund')}</span>
            <span className="title-s whitespace-nowrap">{formatBaht(paidSatang)}</span>
          </p>
        )}
        <CancelRoundForm roundId={id} hasPeople={people > 0} />
      </section>
    </PanelScreen>
  )
}
