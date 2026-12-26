import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { TabBar } from '@/components/layout/tab-bar'
import { getPathname, Link } from '@/i18n/navigation'
import { formatDay, formatTime, formatWeekday } from '@/lib/format'
import { getMapUrl, getPlace } from './place'
import type { BookingDetail } from './queries'

const TICKET_SIZE = 380

export function BookedScreen({ booking }: { booking: BookingDetail }) {
  const t = useTranslations('booked')
  const { craft } = booking.workshop

  return (
    <>
      <div className="mm-scene min-h-dvh pb-[120px] md:pb-[90px]">
        <div className="hidden md:block">
          <SiteHeader />
        </div>
        <main id="main" className="gutter pt-[26px] text-center md:pt-[34px]">
          <h1 className="title-l md:text-[clamp(32px,4.4vw,52px)] md:leading-[1.4]">
            {t('title')}
          </h1>
          <p className="body-l">{t('body')}</p>
          <Image
            src="/brand/art/ticket.png"
            alt=""
            width={TICKET_SIZE}
            height={TICKET_SIZE}
            preload
            className="mx-auto -mb-[84px] block size-[300px] max-w-[86vw] object-contain md:-mb-[108px] md:size-[380px]"
          />
          <Ticket booking={booking} />
          <p className="mm-glass mx-auto mt-3.5 flex max-w-[820px] items-center gap-4 rounded-(--radius-l) px-4 py-3 text-left md:mt-4 md:px-6 md:py-3.5">
            <span
              aria-hidden
              className="size-10 flex-none rounded-[50%_46%_54%_48%] shadow-[inset_0_4px_5px_rgb(255_255_255/0.55)]"
              style={{ background: `var(--craft-${craft})` }}
            />
            <span className="label">{t(`stain.${craft}`)}</span>
          </p>
        </main>
      </div>
      <TabBar current="tickets" />
    </>
  )
}

function Ticket({ booking }: { booking: BookingDetail }) {
  const t = useTranslations('booked')
  const tWorkshop = useTranslations('workshop')
  const locale = useLocale()
  const { workshop, startsAt, endsAt, booker, people } = booking
  const facts = [
    { label: t('day'), value: `${formatWeekday(startsAt, locale)} ${formatDay(startsAt, locale)}` },
    {
      label: t('time'),
      value: tWorkshop('timeRange', { start: formatTime(startsAt), end: formatTime(endsAt) }),
    },
    { label: t('booker'), value: `${booker.name} ${booker.lastName}` },
    { label: t('people'), value: tWorkshop('people', { count: people }) },
  ]

  return (
    <section className="mm-glass mm-glass--panel mx-auto flex max-w-[820px] flex-col gap-4 p-[22px] text-left md:gap-[22px] md:px-9 md:py-8">
      <div>
        <h2 className="title-s md:text-[26px] md:leading-[1.4]">{workshop.title}</h2>
        <p>{getPlace(workshop)}</p>
      </div>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-[15px]">{label}</dt>
            <dd className="label wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap">
        <a href={getMapUrl(workshop)} target="_blank" rel="noreferrer" className="mm-btn">
          {t('directions')}
        </a>
        <a
          href={getPathname({ href: `/checkout/${booking.id}/calendar`, locale })}
          download
          className="mm-btn mm-btn--soft"
        >
          {t('calendar')}
        </a>
        <Link href="/tickets" className="mm-btn mm-btn--soft max-md:hidden">
          {t('allTickets')}
        </Link>
      </div>
    </section>
  )
}
