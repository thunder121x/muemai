import { useTranslations } from 'next-intl'
import { MessageScreen } from '@/components/layout/message-screen'
import type { BookingDetail } from '@/features/booking/queries'
import { Link } from '@/i18n/navigation'
import { formatBaht } from '@/lib/format'

/** The teacher called the class off, before or after this person finished paying. */
export function ClassCancelledScreen({ booking }: { booking: BookingDetail }) {
  const t = useTranslations('tickets')
  const { cancelReason: reason, isPaidByOther, workshop } = booking
  const amount = formatBaht(booking.priceSatang * booking.people)
  const body = [
    reason && t('houseSays', { house: workshop.house, reason }),
    booking.paidAt && t(isPaidByOther ? 'fullRefundGift' : 'fullRefund', { amount }),
  ]

  return (
    <MessageScreen
      art="/brand/art/hand-plasters.png"
      title={t('classCancelled')}
      body={body.filter(Boolean).join(' ')}
      action={
        <Link href={`/workshops/${workshop.slug}`} className="mm-btn">
          {t('otherDay')}
        </Link>
      }
    />
  )
}
