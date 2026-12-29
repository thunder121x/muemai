import { useLocale, useTranslations } from 'next-intl'
import type { BookingDetail } from '@/features/booking/queries'
import { getRefundSteps } from '@/features/workshops/detail/round-options'
import { getRefundSatang, getRefundStage } from '@/features/workshops/refund'
import { RefundStepList } from '@/features/workshops/refund-step-list'
import { formatBaht, formatRoundStart } from '@/lib/format'
import { CancelButton } from './cancel-button'
import { PanelScreen } from './panel-screen'

export function CancelScreen({ booking, now }: { booking: BookingDetail; now: Date }) {
  const t = useTranslations('cancel')
  const tWorkshop = useTranslations('workshop')
  const locale = useLocale()
  const { id, workshop, startsAt, people, priceSatang, isPaidByOther, isPaidFromWallet } = booking
  const paid = priceSatang * people
  const refund = getRefundSatang(paid, startsAt, now)
  const stage = getRefundStage(startsAt, now)
  const canChooseWallet = refund > 0 && !isPaidByOther && !isPaidFromWallet
  const getWayText = () => (isPaidByOther ? t('sameWayGift') : t('toWallet'))

  return (
    <PanelScreen title={t('title')}>
      <section className="mm-glass mm-glass--panel flex flex-col gap-3.5 px-5 py-6 md:p-8">
        <div>
          <h2 className="title-m">
            {isPaidByOther ? t(`resultGift.${stage}`) : t(`result.${stage}`)}
          </h2>
          <p className="mt-0.5">
            {workshop.title} · {formatRoundStart(startsAt, locale)}
          </p>
        </div>
        <dl className="flex flex-col gap-3.5">
          <Amount label={isPaidByOther ? t('paidGift') : t('paid')} satang={paid} />
          <Amount label={t('kept')} satang={paid - refund} />
          <div className="flex items-baseline justify-between gap-3 border-t border-(--border) pt-3.5">
            <dt className="label">{isPaidByOther ? t('refundGift') : t('refund')}</dt>
            <dd className="title-s">{formatBaht(refund)}</dd>
          </div>
        </dl>
        {refund > 0 && !canChooseWallet && <p className="text-base">{getWayText()}</p>}
        <RefundStepList steps={getRefundSteps(startsAt, locale, now, tWorkshop)} />
      </section>
      <CancelButton
        bookingId={id}
        refundSatang={refund}
        isPaidByOther={isPaidByOther}
        canChooseWallet={canChooseWallet}
      />
    </PanelScreen>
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
