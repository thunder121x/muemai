import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { TabBar } from '@/components/layout/tab-bar'
import { Icon } from '@/components/ui/icon'
import { CraftTiles } from '@/features/workshops/craft-tiles'
import { WorkshopCard } from '@/features/workshops/workshop-card'
import { formatDay, formatDayRange, getBangkokDay } from '@/lib/format'
import { FilterChips } from './filter-chips'
import type { Filters } from './filters'
import { NearbyResults } from './nearby-results'
import { NoResults } from './no-results'
import { getPeriodRange } from './period'
import type { Province, SearchResult, WaysOut } from './queries'
import { SearchForm } from './search-form'

type SearchScreenProps = {
  filters: Filters
  provinces: readonly Province[]
  results: readonly SearchResult[]
  /** Only used when nothing was found. */
  waysOut: WaysOut
  now: Date
}

export function SearchScreen({ filters, provinces, results, waysOut, now }: SearchScreenProps) {
  const t = useTranslations('search')

  return (
    <>
      <SearchHeader filters={filters} provinces={provinces} count={results.length} now={now} />
      <main id="main" className="gutter pt-6 pb-[130px] md:pt-11 md:pb-[72px]">
        <h2 className="sr-only">{t('results')}</h2>
        {results.length === 0 ? (
          <NoResults {...waysOut} />
        ) : (
          <NearbyResults items={results.map(toItem)} />
        )}
        {filters.craft && (
          <section className="mm-scene mt-[60px] hidden rounded-(--radius-xl) px-[clamp(16px,3vw,40px)] pt-[34px] pb-9 md:block">
            <h2 className="title-m mb-[46px]">{t('others')}</h2>
            <CraftTiles except={filters.craft} />
          </section>
        )}
      </main>
      <TabBar current="search" />
    </>
  )
}

const toItem = (result: SearchResult) => {
  const { slug, latitude, longitude, roundId } = result
  return {
    id: slug,
    place: latitude !== null && longitude !== null ? { latitude, longitude } : null,
    // Drawn on the server, because browsers can spell Thai dates differently.
    card: <WorkshopCard workshop={result} roundId={roundId} />,
  }
}

type SearchHeaderProps = Omit<SearchScreenProps, 'results' | 'waysOut'> & { count: number }

function SearchHeader({ filters, provinces, count, now }: SearchHeaderProps) {
  const t = useTranslations()
  const craft = filters.craft ? t(`crafts.${filters.craft}`) : t('search.anyCraft')
  const place =
    provinces.find(({ value }) => value === filters.province)?.name ?? t('search.anyProvince')
  const days = useDays(filters, now)

  return (
    <header className="mm-scene relative overflow-hidden rounded-b-(--radius-xl) pb-[22px] md:pb-[34px]">
      <SiteHeader />
      <Image
        src="/brand/art/magnifier.png"
        alt=""
        width={250}
        height={250}
        className="absolute top-[68px] right-1.5 size-28 md:top-[88px] md:right-[25vw] md:size-[clamp(0px,calc(40vw-150px),250px)]"
      />
      <div className="gutter relative pt-4 md:pt-9">
        <h1
          aria-live="polite"
          className="title-l pr-28 md:pr-0 md:text-[clamp(32px,4.4vw,52px)] md:leading-[1.4]"
        >
          {count > 0 ? t('search.found', { count }) : t('search.none')}
        </h1>
        <p className="md:hidden">{days}</p>
        <p className="body-l mb-6 hidden md:block">{[craft, place, days].join(' · ')}</p>

        <search aria-label={t('home.searchLabel')}>
          <div className="hidden md:block">
            <SearchForm filters={filters} provinces={provinces} />
          </div>
          <details className="group mt-4 md:hidden">
            <summary className="mm-glass flex min-h-[60px] cursor-pointer list-none items-center gap-3 px-5 font-semibold [&::-webkit-details-marker]:hidden">
              <Icon name="search" />
              <span className="sr-only">{t('home.searchLabel')}: </span>
              {[craft, place].join(' · ')}
            </summary>
            <div className="mt-3">
              <SearchForm filters={filters} provinces={provinces} />
            </div>
          </details>
        </search>
        <FilterChips filters={filters} />
      </div>
    </header>
  )
}

/** "9 ถึง 17 ม.ค.", one day at the end of a period, or "any day". */
function useDays({ when }: Filters, now: Date) {
  const t = useTranslations('search')
  const locale = useLocale()
  if (!when) return t('anyDay')

  const { from, to } = getPeriodRange(when, now)
  const lastDay = new Date(to.getTime() - 1)
  return getBangkokDay(from) === getBangkokDay(lastDay)
    ? formatDay(from, locale)
    : t('dates', formatDayRange(from, lastDay, locale))
}
