import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon } from '@/components/ui/icon'
import type { Province } from '@/features/search/queries'
import { SearchForm } from '@/features/search/search-form'
import { CraftTiles } from '@/features/workshops/craft-tiles'
import { Link } from '@/i18n/navigation'

/** The design suggests a class for this weekend. */
const FIRST_SEARCH = { when: 'weekend' } as const

export function Hero({ provinces }: { provinces: readonly Province[] }) {
  const t = useTranslations('home')

  return (
    <header className="mm-scene relative overflow-hidden rounded-b-(--radius-xl) pb-7 md:pb-10">
      <SiteHeader />

      <div className="gutter relative md:flex md:items-center md:gap-6">
        <div className="relative z-1 max-w-[180px] pt-5 pb-[22px] md:max-w-none md:flex-1 md:py-9">
          <h1 className="font-(family-name:--font-display) text-[35px] leading-[1.4] font-medium md:text-[clamp(42px,6vw,76px)] md:leading-[1.35]">
            {/* Set by hand: browsers may split the brand name มือใหม่ across lines. */}
            {t.rich('heroTitle', {
              phone: () => <br className="md:hidden" />,
              desktop: () => <br className="hidden md:inline" />,
            })}
          </h1>
          <p className="body-l mt-3.5 hidden max-w-[430px] md:block">{t('heroBody')}</p>
        </div>
        <HeroArt alt={t('heroArt')} />
      </div>

      <div className="gutter relative md:-mt-5">
        <search aria-label={t('searchLabel')}>
          <Link
            href="/workshops"
            className="mm-glass flex min-h-[60px] items-center gap-3 px-5 font-semibold md:hidden"
          >
            <Icon name="search" />
            {t('searchPrompt')}
          </Link>
          <div className="hidden md:block">
            <SearchForm filters={FIRST_SEARCH} provinces={provinces} />
          </div>
        </search>
      </div>
      <div className="gutter pt-[42px] md:pt-[58px]">
        <CraftTiles />
      </div>
    </header>
  )
}

function HeroArt({ alt }: { alt: string }) {
  return (
    <div className="absolute -top-3 -right-3.5 size-[262px] max-w-[62%] md:relative md:inset-auto md:h-[min(470px,48vw)] md:w-auto md:max-w-none md:flex-1">
      <Image
        src="/brand/art/brand-hand.png"
        alt={alt}
        width={560}
        height={560}
        preload
        className="md:absolute md:top-1.5 md:left-1/2 md:w-[min(560px,50vw)] md:max-w-none md:-translate-x-[48%]"
      />
      <FloatingArt src="/brand/art/house.png" className="bottom-[84px] left-0" />
      <FloatingArt src="/brand/art/ticket.png" className="top-10 right-0" />
    </div>
  )
}

function FloatingArt({ src, className }: { src: string; className: string }) {
  return (
    <div
      className={`mm-glass mm-glass--clear absolute hidden size-[120px] rounded-(--radius-l) lg:block ${className}`}
    >
      <Image src={src} alt="" width={124} height={124} className="absolute -top-[18px] left-0" />
    </div>
  )
}
