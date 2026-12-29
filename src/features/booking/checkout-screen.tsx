import { useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'
import { BookingSummary } from './booking-summary'
import { GuestsForm } from './guests-form'
import type { BookingDetail } from './queries'

type CheckoutScreenProps = {
  booking: BookingDetail
  now: Date
  balanceSatang: number
  isWalletFirst: boolean
}

export function CheckoutScreen(props: CheckoutScreenProps) {
  const { booking, now, balanceSatang, isWalletFirst } = props
  const t = useTranslations('checkout')
  const workshopPath = `/workshops/${booking.workshop.slug}`
  const guests = Array.from({ length: booking.people - 1 }, (_, index) => ({
    name: booking.guests[index]?.name ?? '',
    phone: booking.guests[index]?.phone ?? '',
  }))

  return (
    <div className="relative">
      <div className="mm-scene absolute inset-x-0 top-0 h-[150px] md:h-[400px]" />
      <div className="hidden md:block">
        <SiteHeader />
      </div>
      <main id="main" className="gutter relative pt-5 pb-[130px] md:pt-8 lg:pb-20">
        <div className="mb-5 flex items-center gap-3 text-on-hero md:mb-6 md:block">
          <Link
            href={workshopPath}
            aria-label={t('back')}
            className="mm-glass mm-round flex-none md:hidden"
          >
            <Icon name="back" />
          </Link>
          <Link
            href={workshopPath}
            className="hidden min-h-11 items-center font-semibold md:inline-flex"
          >
            {t('back')}
          </Link>
          <h1 className="title-m md:text-[clamp(32px,4.4vw,52px)] md:leading-[1.4]">
            {t('title')}
          </h1>
        </div>
        <GuestsForm
          // Starts over when the group changes. Saving must not do that: paying is still going on.
          key={guests.length}
          bookingId={booking.id}
          defaultValues={{ guests, note: booking.noteToTeacher ?? '' }}
          totalSatang={booking.priceSatang * booking.people}
          balanceSatang={balanceSatang}
          isWalletFirst={isWalletFirst}
          booker={<Booker booker={booking.booker} />}
          summary={<BookingSummary booking={booking} now={now} />}
        />
      </main>
    </div>
  )
}

function Booker({ booker }: Pick<BookingDetail, 'booker'>) {
  const t = useTranslations('checkout')

  return (
    <section className="rounded-(--radius-l) bg-surface p-4 md:p-6">
      <h2 className="title-s mb-2">{t('you')}</h2>
      <p className="wrap-anywhere">
        {booker.name} {booker.lastName}
        <br />
        {booker.email}
        <br />
        {booker.phone}
      </p>
    </section>
  )
}
