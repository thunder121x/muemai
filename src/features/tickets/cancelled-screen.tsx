import { useTranslations } from 'next-intl'
import { MessageScreen } from '@/components/layout/message-screen'
import type { BookingDetail } from '@/features/booking/queries'
import { Link } from '@/i18n/navigation'
import { formatBaht } from '@/lib/format'

export function CancelledScreen({ booking }: { booking: BookingDetail }) {
  const t = useTranslations('cancel')
  const refund = booking.refundSatang ?? 0
  const amount = formatBaht(refund)
  const getRefundText = () => {
    if (booking.isPaidByOther) return t('doneRefundGift', { amount })
    return booking.isRefundToWallet
      ? t('doneRefundWallet', { amount })
      : t('doneRefund', { amount })
  }

  return (
    <MessageScreen
      art="/brand/art/hand-clean.png"
      title={t('doneTitle')}
      body={refund > 0 ? getRefundText() : t('doneNoRefund')}
      action={
        <div className="flex flex-col gap-2.5 md:flex-row">
          <Link href="/" className="mm-btn">
            {t('findAnother')}
          </Link>
          <Link href="/tickets" className="mm-btn mm-btn--soft">
            {t('back')}
          </Link>
        </div>
      }
    />
  )
}
