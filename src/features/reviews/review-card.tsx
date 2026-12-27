import { useLocale, useTranslations } from 'next-intl'
import { formatDay } from '@/lib/format'
import type { Review } from './queries'
import { Stars } from './stars'

export function ReviewCard({ review }: { review: Review }) {
  const t = useTranslations('review')
  const locale = useLocale()
  const { rating, tags, body, name, people, startsAt } = review
  const text = body || tags.map((tag) => t(tag)).join(', ')
  const visit = { name, date: formatDay(startsAt, locale) }

  return (
    <article className="mm-review">
      <Stars rating={rating} label={t('starsOf', { count: rating })} />
      {text && <p className="wrap-anywhere whitespace-pre-line">{text}</p>}
      <small>{people === 1 ? t('visitedAlone', visit) : t('visited', visit)}</small>
    </article>
  )
}
