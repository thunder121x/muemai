import { useLocale, useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon } from '@/components/ui/icon'
import type { BookingDetail } from '@/features/booking/queries'
import { getRefundSteps } from '@/features/workshops/detail/round-options'
import { getRefundSatang, getRefundStage } from '@/features/workshops/refund'
import { RefundStepList } from '@/features/workshops/refund-step-list'
import { Link } from '@/i18n/navigation'
import { formatBaht, formatRoundStart } from '@/lib/format'
import { CancelButton } from './cancel-button'

export function CancelScreen({ booking, now }: { booking: BookingDetail; now: Date }) {
  const t = useTranslations('cancel')
  const tWorkshop = useTranslations('workshop')
  const locale = useLocale()
  const { id, workshop, startsAt, people, priceSatang } = booking
  const paid = priceSatang * people
  const refund = getRefundSatang(paid, startsAt, now)

  return (
    <div className="mm-scene min-h-dvh pb-10">
      <div className="hidden md:block">
        <SiteHeader />
      </div>
      <main id="main" className="gutter pt-5 md:pt-8">
        <div className="mx-auto max-w-[560px]">
          <div className="flex items-center gap-3">
            <Link href="/tickets" aria-label={t('back')} className="mm-glass mm-round flex-none">
              <Icon name="back" />
            </Link>
            <h1 className="title-m">{t('title')}</h1>
          </div>
          <section className="mm-glass mm-glass--panel mt-7 flex flex-col gap-3.5 px-5 py-6 md:p-8">
            <div>
              <h2 className="title-m">{t(`result.${getRefundStage(startsAt, now)}`)}</h2>
              <p className="mt-0.5">
                {workshop.title} · {formatRoundStart(startsAt, locale)}
              </p>
            </div>
            <dl className="flex flex-col gap-3.5">
              <Amount label={t('paid')} satang={paid} />
              <Amount label={t('kept')} satang={paid - refund} />
              <div className="flex items-baseline justify-between gap-3 border-t border-(--border) pt-3.5">
                <dt className="label">{t('refund')}</dt>
                <dd className="title-s">{formatBaht(refund)}</dd>
              </div>
            </dl>
            {refund > 0 && <p className="text-base">{t('sameWay')}</p>}
            <RefundStepList steps={getRefundSteps(startsAt, locale, now, tWorkshop)} />
          </section>
          <CancelButton bookingId={id} refundSatang={refund} />
        </div>
      </main>
    </div>
  )
}

function Amount({ label, satang }: { label: string; satang: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt>{label}</dt>
      <dd className="label">{formatBaht(satang)}</dd>
    </div>
  )
}
