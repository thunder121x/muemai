import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'
import type { WorkshopDetail } from '../queries'
import { BookingBar } from './booking-bar'
import { BookingPanel } from './booking-panel'
import { BookingProvider, type InitialChoice } from './booking-provider'
import type { RoundOption } from './round-options'
import { WorkshopFacts } from './workshop-facts'
import { WorkshopStory } from './workshop-story'

type WorkshopScreenProps = {
  workshop: WorkshopDetail
  rounds: readonly RoundOption[]
  initialChoice?: InitialChoice
}

/** Phones show the photo first, edge to edge. Larger screens lead with the title on pink. */
export function WorkshopScreen({ workshop, rounds, initialChoice }: WorkshopScreenProps) {
  const t = useTranslations('nav')

  return (
    <BookingProvider
      slug={workshop.slug}
      rounds={rounds}
      priceSatang={workshop.priceSatang}
      initialChoice={initialChoice}
    >
      <div className="relative">
        <div className="mm-scene absolute inset-x-0 top-0 hidden h-[500px] md:block" />
        <div className="hidden md:block">
          <SiteHeader />
        </div>

        <main
          id="main"
          className="gutter relative flex flex-col gap-5 pb-[150px] md:gap-7 md:pt-10 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(340px,380px)] lg:gap-x-9 lg:gap-y-8 lg:pb-[72px]"
        >
          <Link
            href="/"
            aria-label={t('back')}
            className="mm-glass mm-round absolute top-5 left-4 z-10 md:hidden"
          >
            <Icon name="back" />
          </Link>
          <Heading workshop={workshop} />
          <Image
            src={workshop.imagePath}
            alt={workshop.imageAlt}
            width={1200}
            height={800}
            preload
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="-order-1 -mx-4 h-[372px] w-[calc(100%+2rem)] max-w-none object-cover md:order-none md:mx-0 md:aspect-3/2 md:h-auto md:w-full md:rounded-(--radius-xl) lg:col-start-1"
          />
          <div className="lg:col-start-1">
            <WorkshopFacts house={workshop.house} />
          </div>
          <div className="lg:col-start-2 lg:row-span-3 lg:row-start-2">
            <BookingPanel />
          </div>
          <div className="lg:col-start-1">
            <WorkshopStory workshop={workshop} />
          </div>
          <BookingBar />
        </main>
      </div>
    </BookingProvider>
  )
}

function Heading({ workshop }: { workshop: WorkshopDetail }) {
  const t = useTranslations('workshop')

  return (
    <div className="relative -mx-4 -mt-16 flex flex-col items-start gap-1.5 rounded-t-(--radius-xl) bg-background px-4 pt-6 md:m-0 md:gap-2.5 md:bg-transparent md:p-0 md:text-on-hero lg:col-span-2">
      <div className="flex flex-wrap gap-2">
        {workshop.isBeginnerFriendly && <span className="mm-tag">{t('beginner')}</span>}
        {workshop.isSoloFriendly && (
          <span className="mm-tag bg-(--primary-soft) text-on-primary-soft">{t('solo')}</span>
        )}
      </div>
      <h1 className="title-m text-balance md:text-[clamp(36px,5vw,60px)] md:leading-[1.4]">
        {workshop.title}
      </h1>
    </div>
  )
}
