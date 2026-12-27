import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { formatBaht } from '@/lib/format'
import { BUDGET_SATANG, getSearchPath, SWITCHES, type Filters } from './filters'

/** Each chip opens the same search with that filter turned on or off. */
export function FilterChips({ filters }: { filters: Filters }) {
  const t = useTranslations('search')

  return (
    <nav
      aria-label={t('filters')}
      className="-mx-4 mt-3.5 -mb-[22px] flex gap-2 overflow-x-auto px-4 pt-1 pb-[34px] [scrollbar-width:none] md:m-0 md:mt-[18px] md:flex-wrap md:gap-2.5 md:overflow-visible md:p-0"
    >
      {SWITCHES.map((name) => {
        const isOn = Boolean(filters[name])
        return (
          <Link
            key={name}
            href={getSearchPath({ ...filters, [name]: isOn ? undefined : true })}
            scroll={false}
            aria-current={isOn ? 'true' : undefined}
            className="mm-chip mm-glass aria-[current]:bg-(--primary) aria-[current]:text-(--on-primary)"
          >
            {t(name, { price: formatBaht(BUDGET_SATANG) })}
          </Link>
        )
      })}
    </nav>
  )
}
