import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'

/** The space at the bottom keeps the text clear of the menu on phones. */
export function AboutFooter() {
  const t = useTranslations()

  return (
    <footer className="bg-(--guava-900) text-(--pink-100)">
      <div className="gutter flex flex-wrap items-center justify-between gap-x-12 gap-y-5 pt-9 pb-32 md:pb-9">
        <div>
          <p className="font-(family-name:--font-display) text-[26px] leading-[1.4] font-medium">
            {t('nav.brand')}
          </p>
          <p>{t('story.title')}</p>
        </div>
        <Link
          href="/workshops"
          className="inline-flex min-h-11 items-center font-semibold focus-visible:outline-(--pink-100)"
        >
          {t('nav.workshops')}
        </Link>
      </div>
    </footer>
  )
}
