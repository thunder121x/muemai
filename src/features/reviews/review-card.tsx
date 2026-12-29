import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { formatDay } from '@/lib/format'
import type { Review } from './queries'
import { Stars } from './stars'

type ReviewCardProps = {
  review: Review
  /** Who answered. */
  house: string
  children?: ReactNode
}

export function ReviewCard({ review, house, children }: ReviewCardProps) {
  const t = useTranslations('review')
  const locale = useLocale()
  const { rating, tags, body, name, people, startsAt, photos, reply } = review
  const text = body || tags.map((tag) => t(tag)).join(', ')
  const visit = { name, date: formatDay(startsAt, locale) }

  return (
    <article className="mm-review">
      <Stars rating={rating} label={t('starsOf', { count: rating })} />
      {text && <p className="wrap-anywhere whitespace-pre-line">{text}</p>}
      <small>{people === 1 ? t('visitedAlone', visit) : t('visited', visit)}</small>
      {photos.length > 0 && (
        <ul className="mt-1 grid max-w-[480px] grid-cols-3 gap-2">
          {photos.map(({ path, alt }) => (
            <li key={path}>
              <a href={path} className="block overflow-hidden rounded-(--radius-m)">
                <Image
                  src={path}
                  alt={alt}
                  width={320}
                  height={320}
                  sizes="160px"
                  className="aspect-square w-full object-cover"
                />
              </a>
            </li>
          ))}
        </ul>
      )}
      {reply && (
        <div className="mt-1 rounded-(--radius-m) bg-surface-raised px-3.5 py-3">
          <b>{t('replyFrom', { house })}</b>
          <p className="wrap-anywhere whitespace-pre-line">{reply}</p>
        </div>
      )}
      {children}
    </article>
  )
}
