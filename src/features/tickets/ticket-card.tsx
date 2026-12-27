import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { getPlace } from '@/features/booking/place'
import { Link } from '@/i18n/navigation'
import { formatRoundStart, getBangkokDay } from '@/lib/format'
import type { Ticket } from './queries'

export function TicketCard({ ticket, now }: { ticket: Ticket; now: Date }) {
  const t = useTranslations('tickets')
  const tWorkshop = useTranslations('workshop')
  const locale = useLocale()
  const { id, people, startsAt, workshop } = ticket
  const days = Math.max(0, getBangkokDay(startsAt) - getBangkokDay(now))
  const when = days === 0 ? t('today') : days === 1 ? t('tomorrow') : t('daysLeft', { days })

  return (
    <div className="mm-glass mm-glass--panel p-2.5 md:p-3.5">
      <article className="mm-ticket rounded-[28px] bg-surface-raised">
        <Image
          src={workshop.imagePath}
          alt={workshop.imageAlt}
          width={680}
          height={510}
          sizes="(min-width: 768px) 320px, 100vw"
          className="mm-ticket__photo max-md:h-[190px]"
        />
        <div className="mm-ticket__body max-md:border-t-[3px] max-md:border-l-0 max-md:border-dotted max-md:border-t-(--pink-300)">
          <span className="mm-tag mm-tag--success">{when}</span>
          <div>
            <h2 className="title-s">{workshop.title}</h2>
            <p className="text-base text-ink-muted">
              {formatRoundStart(startsAt, locale)} · {tWorkshop('people', { count: people })}
              <br />
              {getPlace(workshop)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/checkout/${id}`}
              aria-label={t('openTitle', { title: workshop.title })}
              className="mm-btn mm-btn--s"
            >
              {t('open')}
            </Link>
            {startsAt > now && (
              <Link
                href={`/tickets/${id}/send`}
                aria-label={t('sendTitle', { title: workshop.title })}
                className="mm-btn mm-btn--soft mm-btn--s"
              >
                {t('send')}
              </Link>
            )}
            {startsAt > now && (
              <Link
                href={`/tickets/${id}/cancel`}
                aria-label={t('cancelTitle', { title: workshop.title })}
                className="mm-btn mm-btn--soft mm-btn--s"
              >
                {t('cancel')}
              </Link>
            )}
          </div>
        </div>
      </article>
    </div>
  )
}
