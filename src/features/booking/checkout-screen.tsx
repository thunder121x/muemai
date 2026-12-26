import { useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'
import { formatBaht } from '@/lib/format'
import { BookingSummary } from './booking-summary'
import { GuestsForm } from './guests-form'
import type { BookingDetail } from './queries'

export function CheckoutScreen({ booking, now }: { booking: BookingDetail; now: Date }) {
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
          // Starts over when the saved details change, but keeps what is being typed otherwise.
          key={JSON.stringify([guests, booking.noteToTeacher])}
          bookingId={booking.id}
          defaultValues={{ guests, note: booking.noteToTeacher ?? '' }}
          total={formatBaht(booking.priceSatang * booking.people)}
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
