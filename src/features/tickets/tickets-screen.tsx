import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { TabBar } from '@/components/layout/tab-bar'
import { Icon } from '@/components/ui/icon'
import { CRAFT_ART } from '@/features/workshops/crafts'
import { Link } from '@/i18n/navigation'
import { formatBaht, formatDay, formatRoundStart } from '@/lib/format'
import { CancelledClasses } from './cancelled-classes'
import type { getTickets, Ticket } from './queries'
import { TicketCard } from './ticket-card'

const ART_SIZE = 150

type TicketsScreenProps = Awaited<ReturnType<typeof getTickets>> & {
  now: Date
  /** Only for teachers. */
  ownHouse?: string
}

export function TicketsScreen({
  upcoming,
  past,
  sent,
  cancelled,
  now,
  ownHouse,
}: TicketsScreenProps) {
  const t = useTranslations('tickets')

  return (
    <>
      <div className="relative min-h-page">
        <div className="mm-scene absolute inset-x-0 top-0 h-[240px] overflow-hidden md:h-[360px]" />
        <SiteHeader />
        <main id="main" className="gutter relative pt-4 pb-[130px] md:pt-[34px] md:pb-20">
          <Image
            src="/brand/art/ticket.png"
            alt=""
            width={ART_SIZE}
            height={ART_SIZE}
            className="absolute -top-3 right-2 -z-0 size-[120px] object-contain md:right-[5vw] md:size-[150px]"
          />
          <h1 className="title-l relative text-on-hero md:text-[clamp(32px,4.4vw,52px)] md:leading-[1.4]">
            {t('title')}
          </h1>
          <p className="relative mb-6 min-h-[1.6em] text-on-hero">
            {upcoming.length > 0 && t('waiting', { count: upcoming.length })}
          </p>
          <div className="relative flex max-w-[960px] flex-col gap-3 md:gap-5">
            {ownHouse && <TeacherEntry house={ownHouse} />}
            <CancelledClasses tickets={cancelled} />
            {upcoming.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} now={now} />
            ))}
            {upcoming.length + cancelled.length === 0 && <NoTickets />}
            {sent.length > 0 && <SentTickets tickets={sent} />}
            {past.length > 0 && <PastTickets tickets={past} />}
          </div>
        </main>
      </div>
      <TabBar current="tickets" />
    </>
  )
}

function TeacherEntry({ house }: { house: string }) {
  const t = useTranslations('teach')

  return (
    <Link href="/teach" className="mm-row">
      <Image src="/brand/art/house.png" alt="" width={64} height={64} />
      <span className="mm-row__main">
        {t('entry', { house })}
        <small>{t('entryHint')}</small>
      </span>
      <Icon name="next" size={20} />
    </Link>
  )
}

function NoTickets() {
  const t = useTranslations('tickets')

  return (
    <section className="mm-glass mm-glass--panel flex flex-col items-center px-6 py-8 text-center">
      <h2 className="title-m">{t('emptyTitle')}</h2>
      <p className="mt-1 mb-5">{t('emptyBody')}</p>
      <Link href="/" className="mm-btn">
        {t('findClass')}
      </Link>
    </section>
  )
}

/** Paid by this person, but a friend goes. Shown so nobody wonders whether the link worked. */
function SentTickets({ tickets }: { tickets: readonly Ticket[] }) {
  const t = useTranslations('tickets')
  const locale = useLocale()

  return (
    <section className="mt-4">
      <h2 className="title-m mb-3">{t('sent')}</h2>
      <ul className="flex flex-col gap-3">
        {tickets.map(({ id, status, refundSatang, isClassCancelled, startsAt, workshop }) => (
          <li key={id} className="mm-row">
            <Image src={CRAFT_ART[workshop.craft]} alt="" width={64} height={64} />
            <span className="mm-row__main">
              {workshop.title}
              <small>{formatRoundStart(startsAt, locale)}</small>
              {status === 'cancelled' && (
                <small>
                  {refundSatang
                    ? t(isClassCancelled ? 'sentClassCancelled' : 'sentRefund', {
                        amount: formatBaht(refundSatang),
                      })
                    : t('sentCancelled')}
                </small>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function PastTickets({ tickets }: { tickets: readonly Ticket[] }) {
  const t = useTranslations('tickets')
  const tWorkshop = useTranslations('workshop')
  const tReview = useTranslations('review')
  const locale = useLocale()

  return (
    <section className="mt-4">
      <h2 className="title-m mb-3">{t('past')}</h2>
      <ul className="flex flex-col gap-3">
        {tickets.map(({ id, people, startsAt, workshop, canReview }) => (
          <li key={id} className="mm-row">
            <Image src={CRAFT_ART[workshop.craft]} alt="" width={64} height={64} />
            <span className="mm-row__main">
              {workshop.title}
              <small>
                {formatDay(startsAt, locale)} · {tWorkshop('people', { count: people })}
              </small>
            </span>
            {canReview ? (
              <Link
                href={`/tickets/${id}/review`}
                aria-label={tReview('writeFor', { title: workshop.title })}
                className="mm-btn mm-btn--s"
              >
                {tReview('write')}
              </Link>
            ) : (
              <Link
                href={`/workshops/${workshop.slug}`}
                aria-label={t('goAgainTo', { title: workshop.title })}
                className="mm-btn mm-btn--soft mm-btn--s"
              >
                {t('goAgain')}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
