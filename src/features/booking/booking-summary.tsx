import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { getRefundDates, getRefundStage } from '@/features/workshops/refund'
import { formatBaht, formatDay, formatRoundStart } from '@/lib/format'
import { Countdown } from './countdown'
import type { BookingDetail } from './queries'

const PHOTO_SIZE = 84

export function BookingSummary({ booking, now }: { booking: BookingDetail; now: Date }) {
  const t = useTranslations('checkout')
  const locale = useLocale()
  const { workshop, people, priceSatang, startsAt, heldUntil } = booking
  const { lastFull, lastHalf } = getRefundDates(startsAt)
  const refund = {
    full: () => t('refundFull', { date: formatDay(lastFull, locale) }),
    half: () => t('refundHalf', { date: formatDay(lastHalf, locale) }),
    none: () => t('refundNone'),
  }[getRefundStage(startsAt, now)]

  return (
    <>
      <div className="flex items-center gap-3.5">
        <Image
          src={workshop.imagePath}
          alt=""
          width={PHOTO_SIZE}
          height={PHOTO_SIZE}
          className="size-[84px] flex-none rounded-(--radius-m) object-cover"
        />
        <div>
          <h2 className="title-s">{workshop.title}</h2>
          <p className="text-base">
            {formatRoundStart(startsAt, locale)}
            <br />
            {workshop.house} · {workshop.district} {workshop.province}
          </p>
        </div>
      </div>
      <Countdown secondsLeft={Math.ceil((heldUntil.getTime() - now.getTime()) / 1000)} />
      <p className="flex items-baseline justify-between gap-3 border-t border-(--border) pt-4">
        <span className="label">{t('priceTimes', { price: formatBaht(priceSatang), people })}</span>
        <span className="title-s">{formatBaht(priceSatang * people)}</span>
      </p>
      <p className="text-center text-[15px]">{refund()}</p>
    </>
  )
}
