import { useLocale, useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import { Link } from '@/i18n/navigation'
import { formatDay, formatRoundStart } from '@/lib/format'
import type { HandClass } from './queries'

/** Where each stain came from, and the ones on their way. */
export function MyClasses({ classes }: { classes: readonly HandClass[] }) {
  const t = useTranslations('hand')

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6">
        <h2 className="title-m">{t('classes')}</h2>
        <Link href="/tickets" className="text-link inline-flex min-h-11 items-center">
          {t('allTickets')}
        </Link>
      </div>
      <ul className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        {classes.map((item) => (
          <ClassRow key={item.id} item={item} />
        ))}
      </ul>
    </section>
  )
}

function ClassRow({ item }: { item: HandClass }) {
  const t = useTranslations('hand')
  const tReview = useTranslations('review')
  const locale = useLocale()
  const { id, isUpcoming, craft, slug, title, house, startsAt, canReview, hasColor } = item

  return (
    <li className="mm-row" style={{ '--stain': `var(--craft-${craft})` } as CSSProperties}>
      <span className={`hand-blob ${hasColor ? '' : 'hand-blob--empty'}`} />
      <span className="mm-row__main">
        <Link
          href={isUpcoming ? `/tickets/${id}` : `/workshops/${slug}`}
          className="inline-block py-0.5 hover:underline"
        >
          {title}
        </Link>
        <small>
          <span className="max-sm:block">{house}</span>
          <span className="max-sm:hidden"> · </span>
          <span className="max-sm:block">
            {isUpcoming
              ? formatRoundStart(startsAt, locale)
              : t('went', { date: formatDay(startsAt, locale) })}
          </span>
        </small>
      </span>
      {isUpcoming && <span className="mm-tag">{t('upcoming')}</span>}
      {canReview && !isUpcoming && (
        <Link
          href={`/tickets/${id}/review`}
          aria-label={tReview('writeFor', { title })}
          className="mm-btn mm-btn--soft mm-btn--s"
        >
          {tReview('write')}
        </Link>
      )}
    </li>
  )
}
