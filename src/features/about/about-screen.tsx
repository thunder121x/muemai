import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { Link } from '@/i18n/navigation'
import { AboutFooter } from './about-footer'

const STEPS = [
  { name: 'pick', art: '/brand/art/magnifier.png' },
  { name: 'book', art: '/brand/art/wallet.png' },
  { name: 'make', art: '/brand/art/brand-hand.png' },
] as const

const HEADING = 'title-m md:text-4xl md:leading-[1.4]'

export function AboutScreen() {
  return (
    <>
      {/* Lies over the top of the intro, which leaves room for it. */}
      <div className="absolute inset-x-0 top-0 z-10">
        <SiteHeader />
      </div>
      <main id="main">
        <Intro />
        <Steps />
        <Teachers />
      </main>
      <AboutFooter />
    </>
  )
}

function Intro() {
  const t = useTranslations('about')

  return (
    <section className="mm-scene gutter relative flex flex-col overflow-hidden rounded-b-(--radius-xl) pt-16 md:flex-row md:items-center md:gap-8 md:pt-20">
      <div className="min-w-0 pt-7 md:flex-1 md:py-10">
        <h1 className="font-(family-name:--font-display) text-[38px] leading-[1.4] font-medium md:text-[clamp(38px,5.4vw,68px)]">
          {/* Set by hand: browsers may split the brand name มือใหม่ across lines. */}
          {t.rich('heading', { line: () => <br /> })}
        </h1>
        <p className="body-l mt-3 mb-6 max-w-[480px]">{t('body')}</p>
        <Link href="/workshops" className="mm-btn">
          {t('find')}
        </Link>
      </div>
      <Image
        src="/brand/art/hand-full.png"
        alt={t('art')}
        width={430}
        height={430}
        preload
        className="mx-auto mt-2.5 -mb-10 size-[290px] object-contain md:size-[min(430px,40vw)]"
      />
    </section>
  )
}

function Steps() {
  const t = useTranslations('about')

  return (
    <section className="gutter pt-10 md:pt-[60px]">
      <h2 className={`${HEADING} mb-5`}>{t('stepsTitle')}</h2>
      <ol className="grid gap-6 md:grid-cols-3 md:gap-8">
        {STEPS.map(({ name, art }) => (
          <li key={name} className="flex items-center gap-4 md:block">
            <Image
              src={art}
              alt=""
              width={150}
              height={150}
              className="size-[104px] flex-none object-contain md:size-[150px]"
            />
            <div>
              <h3 className="title-s md:title-m md:mt-1.5">{t(`${name}Title`)}</h3>
              <p>{t(`${name}Body`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Without a button for now: nobody can apply to teach on the site yet. */
function Teachers() {
  const t = useTranslations('about')

  return (
    <section className="gutter py-10 md:py-16">
      <div className="mm-scene flex flex-col items-center gap-4 rounded-(--radius-xl) px-[clamp(20px,4vw,48px)] py-9 text-center md:flex-row md:gap-6 md:text-left">
        <Image
          src="/brand/art/house.png"
          alt=""
          width={230}
          height={230}
          className="-my-2 size-[170px] flex-none object-contain md:-my-5 md:size-[230px]"
        />
        <div>
          <h2 className={HEADING}>{t('teachTitle')}</h2>
          <p className="body-l mt-1">{t('teachBody')}</p>
          <p className="mt-2">{t('teachSoon')}</p>
        </div>
      </div>
    </section>
  )
}
