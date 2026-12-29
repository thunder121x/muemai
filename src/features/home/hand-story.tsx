import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'

const STEPS = [
  { name: 'clean', art: '/brand/art/hand-clean.png' },
  { name: 'first', art: '/brand/art/hand-1-stain.png' },
  { name: 'third', art: '/brand/art/hand-3-stains.png' },
  { name: 'full', art: '/brand/art/hand-full.png' },
] as const

export function HandStory() {
  const t = useTranslations('story')

  return (
    <section className="gutter pt-10 pb-32 md:py-16">
      <div className="mm-scene rounded-(--radius-xl) px-[clamp(16px,4vw,48px)] pt-8 pb-10 text-center md:pt-11">
        <h2 className="title-m text-balance md:text-4xl md:leading-[1.4]">{t('title')}</h2>
        <p className="body-l mx-auto mt-1.5 mb-5 max-w-[520px]">{t('body')}</p>
        <ol className="grid grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-4">
          {STEPS.map(({ name, art }) => (
            <li key={name}>
              <Image src={art} alt="" width={176} height={176} className="mx-auto" />
              <h3 className="title-s mt-2.5">{t(`${name}Title`)}</h3>
              <p>{t(`${name}Body`)}</p>
            </li>
          ))}
        </ol>
        {/* Larger screens have this link in the menu. */}
        <Link href="/about" className="mm-btn mm-btn--soft mt-7 lg:hidden">
          {t('about')}
        </Link>
      </div>
    </section>
  )
}
