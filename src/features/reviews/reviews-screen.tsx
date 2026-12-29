import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { PanelScreen } from '@/features/tickets/panel-screen'
import type { HouseReviews } from './queries'
import { formatAverage, RatingBreakdown } from './rating'
import { ReviewCard } from './review-card'

export function ReviewsScreen({ slug, name, summary, reviews }: HouseReviews) {
  const t = useTranslations('review')

  return (
    <PanelScreen title={t('heading')} backHref={`/houses/${slug}`}>
      <p className="-mt-4 mb-4">{name}</p>
      <div className="flex flex-col gap-3">
        {summary.count === 0 ? (
          <p className="mm-note">{t('none')}</p>
        ) : (
          <section className="mm-glass mm-glass--panel relative p-5">
            <Image
              src="/brand/art/star.png"
              alt=""
              width={112}
              height={112}
              className="absolute -top-[34px] right-3"
            />
            <p className="mb-3">
              <span className="font-(family-name:--font-display) text-[46px] leading-[1.3] font-medium">
                {formatAverage(summary.average)}
              </span>{' '}
              {t('from', { count: summary.count })}
            </p>
            <RatingBreakdown summary={summary} />
          </section>
        )}
        <p className="text-base">{t('rule')}</p>
        {reviews.map((review) => (
          <ReviewCard key={review.id} review={review} house={name} />
        ))}
        {summary.count > reviews.length && (
          <p className="text-base">{t('latest', { count: reviews.length })}</p>
        )}
      </div>
    </PanelScreen>
  )
}
