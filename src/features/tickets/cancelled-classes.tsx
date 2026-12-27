import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { formatBaht, formatRoundStart } from '@/lib/format'
import type { Ticket } from './queries'

/** Classes the teacher called off. There is no email yet, so this is how people find out. */
export function CancelledClasses({ tickets }: { tickets: readonly Ticket[] }) {
  const t = useTranslations('tickets')
  const locale = useLocale()

  return tickets.map(({ id, startsAt, refundSatang, cancelReason, isPaidByOther, workshop }) => (
    <section key={id} className="mm-glass mm-glass--panel flex flex-col items-start gap-3 p-5">
      <div>
        <span className="mm-tag mm-tag--danger mb-1.5">{t('classCancelled')}</span>
        <h2 className="title-s wrap-anywhere">{workshop.title}</h2>
        <p>{formatRoundStart(startsAt, locale)}</p>
      </div>
      {cancelReason && (
        <p className="wrap-anywhere whitespace-pre-line">
          {t('houseSays', { house: workshop.house, reason: cancelReason })}
        </p>
      )}
      <p className="font-semibold">
        {t(isPaidByOther ? 'fullRefundGift' : 'fullRefund', {
          amount: formatBaht(refundSatang ?? 0),
        })}
      </p>
      <Link
        href={`/workshops/${workshop.slug}`}
        aria-label={t('otherDayOf', { title: workshop.title })}
        className="mm-btn mm-btn--soft mm-btn--s"
      >
        {t('otherDay')}
      </Link>
    </section>
  ))
}
