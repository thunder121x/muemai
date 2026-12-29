import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon } from '@/components/ui/icon'
import { RatingBreakdown, RatingLink } from '@/features/reviews/rating'
import { ReviewCard } from '@/features/reviews/review-card'
import { WorkshopCard } from '@/features/workshops/workshop-card'
import { Link } from '@/i18n/navigation'
import type { House } from './queries'

/** A teacher's page. On phones the reviews have their own page, except when there are none. */
export function HouseScreen({ house }: { house: House }) {
  const t = useTranslations('house')
  const hasReviews = house.summary.count > 0
  const reviewsHref = `/houses/${house.slug}/reviews`

  return (
    <>
      <HouseHeader house={house} />
      <main
        id="main"
        className="gutter relative -mt-20 flex flex-col gap-[22px] pb-10 md:mt-0 md:gap-10 md:pt-12 md:pb-[72px] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:items-start"
      >
        <div className="flex flex-col gap-3 md:gap-7">
          {hasReviews && (
            <div className="mm-glass mm-glass--panel -order-1 px-5 py-3 md:hidden">
              <RatingLink summary={house.summary} href={reviewsHref} />
            </div>
          )}
          {house.story && (
            <section className="order-1 rounded-(--radius-l) bg-surface px-4 py-[18px] md:order-none md:rounded-none md:bg-transparent md:p-0">
              <h2 className="title-s mb-3 md:mb-2 md:text-[28px] md:leading-[1.4]">
                {t('storyTitle')}
              </h2>
              <p className="max-w-[620px] md:text-[19px]">{house.story}</p>
            </section>
          )}
          <HouseFacts house={house} />
          <div className={hasReviews ? 'order-2 max-md:hidden' : 'order-2'}>
            <HouseReviewList house={house} href={reviewsHref} />
          </div>
        </div>

        <section>
          <h2 className="title-m mb-3.5">{t('classes')}</h2>
          {house.classes.length === 0 ? (
            <p className="mm-note">{t('noClasses')}</p>
          ) : (
            <div className="grid gap-[26px] md:max-lg:grid-cols-2">
              {house.classes.map((workshop) => (
                <WorkshopCard key={workshop.slug} workshop={workshop} roundId={workshop.roundId} />
              ))}
            </div>
          )}
          {hasReviews && (
            <div className="mt-5 rounded-(--radius-l) bg-surface p-5 max-md:hidden">
              <RatingBreakdown summary={house.summary} />
            </div>
          )}
        </section>
      </main>
    </>
  )
}

function HouseReviewList({ house, href }: { house: House; href: string }) {
  const t = useTranslations('review')

  return (
    <section>
      <h2 className="title-m mb-1">{t('heading')}</h2>
      <p className="mb-3.5 text-base text-ink-muted">{t('rule')}</p>
      {house.reviews.length === 0 ? (
        <p className="mm-note">{t('none')}</p>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {house.reviews.map((review) => (
            <ReviewCard key={review.id} review={review} house={house.name} />
          ))}
        </div>
      )}
      {house.summary.count > house.reviews.length && (
        <Link href={href} className="mm-btn mm-btn--soft mt-4">
          {t('all')}
        </Link>
      )}
    </section>
  )
}

function HouseHeader({ house }: { house: House }) {
  const t = useTranslations('nav')

  return (
    <header className="mm-scene relative overflow-hidden pb-[104px] md:rounded-b-(--radius-xl) md:pb-0">
      <div className="hidden md:block">
        <SiteHeader />
      </div>
      <div className="gutter relative pt-5 md:flex md:items-center md:gap-8 md:pt-0">
        <Link href="/workshops" aria-label={t('back')} className="mm-glass mm-round md:hidden">
          <Icon name="back" />
        </Link>
        <div className="relative z-1 pt-[34px] md:min-w-0 md:flex-1 md:py-9">
          <h1 className="title-l max-w-[calc(100%-170px)] md:max-w-none md:text-[clamp(38px,5.4vw,68px)] md:leading-[1.4]">
            {house.name}
          </h1>
          <p className="md:text-[19px]">
            {house.district} {house.province}
          </p>
          {house.summary.count > 0 && (
            <div className="mm-glass mt-4 hidden w-fit rounded-(--radius-l) px-5 py-1 md:block">
              <RatingLink summary={house.summary} href={`/houses/${house.slug}/reviews`} />
            </div>
          )}
        </div>
        <Image
          src="/brand/art/house.png"
          alt=""
          width={350}
          height={350}
          preload
          className="absolute top-2.5 right-0.5 size-[200px] md:static md:size-[min(350px,35vw)]"
        />
      </div>
    </header>
  )
}

function HouseFacts({ house }: { house: House }) {
  const t = useTranslations('house')

  return (
    <ul className="flex gap-2">
      {house.groupSize !== null && (
        <HouseFact value={t('people', { count: house.groupSize })} label={t('perRound')} />
      )}
      {house.isSoloFriendly && <HouseFact value={t('alone')} label={t('aloneOk')} />}
      <HouseFact
        value={house.teachesInEnglish ? t('thaiEnglish') : t('thai')}
        label={t('languages')}
      />
    </ul>
  )
}

function HouseFact({ value, label }: { value: string; label: string }) {
  return (
    <li className="min-w-0 flex-1 rounded-(--radius-l) bg-surface px-1.5 py-3 text-center">
      <p className="title-s">{value}</p>
      <p className="text-[15px] leading-[1.45]">{label}</p>
    </li>
  )
}
