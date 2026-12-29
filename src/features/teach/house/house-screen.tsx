import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icon'
import type { Review, ReviewSummary } from '@/features/reviews/queries'
import { RatingLink } from '@/features/reviews/rating'
import { Link } from '@/i18n/navigation'
import { TeachFrame } from '../teach-frame'
import { WaitingReviews } from './waiting-reviews'

type TeachHouseScreenProps = {
  house: { name: string; slug: string; district: string; province: string }
  summary: ReviewSummary
  waiting: { total: number; reviews: readonly Review[] }
  openClasses: number
}

export function TeachHouseScreen({ house, summary, waiting, openClasses }: TeachHouseScreenProps) {
  const t = useTranslations('teachHouse')
  const { name, slug, district, province } = house

  return (
    <TeachFrame
      title={name}
      lead={`${district} ${province}`}
      art="/brand/art/house.png"
      current="house"
    >
      <section className="mm-glass mm-glass--panel flex flex-col items-start px-5 py-3.5">
        {summary.count > 0 ? (
          <RatingLink summary={summary} href={`/houses/${slug}/reviews`} />
        ) : (
          <p className="py-2">{t('noReviews')}</p>
        )}
        <Link href={`/houses/${slug}`} className="text-link inline-flex min-h-11 items-center">
          {t('seeAsLearner')}
        </Link>
      </section>
      <Link href="/teach/classes" className="mm-row">
        <Image src="/brand/art/pot.png" alt="" width={56} height={56} />
        <span className="mm-row__main">
          {t('classes')}
          <small>{t('openClasses', { count: openClasses })}</small>
        </span>
        <Icon name="next" size={20} />
      </Link>
      <WaitingReviews house={name} {...waiting} />
    </TeachFrame>
  )
}
