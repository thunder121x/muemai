import { useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'

const FIELDS = ['what', 'where', 'when'] as const

/** Every part opens the search page, where the choices will be made. */
export function SearchPanel() {
  const t = useTranslations('home')

  return (
    <search aria-label={t('searchLabel')}>
      <Link
        href="/workshops"
        className="mm-glass flex min-h-[60px] items-center gap-3 px-5 font-semibold md:hidden"
      >
        <Icon name="search" />
        {t('searchPrompt')}
      </Link>

      <div className="mm-glass mm-search hidden md:flex">
        {FIELDS.map((field) => (
          <Link key={field} href="/workshops" className="mm-field">
            <small>{t(`${field}Label`)}</small>
            {t(`${field}Value`)}
          </Link>
        ))}
        <Link href="/workshops" className="mm-btn min-h-[60px] flex-[1_0_150px]">
          <Icon name="search" size={20} />
          {t('searchButton')}
        </Link>
      </div>
    </search>
  )
}
