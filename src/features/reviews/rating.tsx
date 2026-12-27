import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { ReviewSummary } from './queries'
import { Stars } from './stars'

export const formatAverage = (average: number) => average.toFixed(1)

export function RatingLink({ summary, href }: { summary: ReviewSummary; href: string }) {
  const t = useTranslations('review')
  const average = formatAverage(summary.average)

  return (
    <Link href={href} className="inline-flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1">
      <Stars rating={summary.average} label={t('starsOf', { count: average })} />
      <span className="label">{t('fromVisitors', { average, count: summary.count })}</span>
    </Link>
  )
}

/** How many people gave each number of stars, and what they liked. */
export function RatingBreakdown({ summary }: { summary: ReviewSummary }) {
  const t = useTranslations('review')

  return (
    <div className="flex flex-col gap-3.5">
      <ul className="flex flex-col gap-1 text-[15px]">
        {summary.ratings.map(({ rating, count }) => (
          <li key={rating} className="flex items-center gap-2.5">
            <span className="w-14">{t('stars', { count: rating })}</span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-raised">
              <span
                className="block h-full rounded-full bg-(--craft-cooking)"
                style={{ width: `${(count / summary.count) * 100}%` }}
              />
            </span>
            <span className="w-6 text-right">{count}</span>
          </li>
        ))}
      </ul>
      {summary.tags.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {summary.tags.map(({ tag, count }) => (
            <li key={tag} className="mm-tag bg-surface-raised text-ink">
              {`${t(tag)} ${count}`}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
