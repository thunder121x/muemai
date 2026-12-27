import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/icon'
import { CRAFTS } from '@/features/workshops/crafts'
import { getPathname } from '@/i18n/navigation'
import { getSearchPath, PERIODS, SWITCHES, type Filters } from './filters'
import type { Province } from './queries'

type SearchFormProps = { filters: Filters; provinces: readonly Province[] }

/** A plain form that opens the search page, so it works before any script has loaded. */
export function SearchForm({ filters, provinces }: SearchFormProps) {
  const t = useTranslations()
  const locale = useLocale()

  return (
    <form
      // The fields only read their values once, so a new search needs new fields.
      key={getSearchPath(filters)}
      action={getPathname({ href: '/workshops', locale })}
      className="mm-glass mm-search"
    >
      <Field name="craft" label={t('home.whatLabel')} value={filters.craft}>
        <option value="">{t('search.anyCraft')}</option>
        {CRAFTS.map((craft) => (
          <option key={craft} value={craft}>
            {t(`crafts.${craft}`)}
          </option>
        ))}
      </Field>
      <Field name="province" label={t('home.whereLabel')} value={filters.province}>
        <option value="">{t('search.anyProvince')}</option>
        {provinces.map(({ value, name }) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </Field>
      <Field name="when" label={t('home.whenLabel')} value={filters.when}>
        <option value="">{t('search.anyDay')}</option>
        {PERIODS.map((period) => (
          <option key={period} value={period}>
            {t(`search.${period}`)}
          </option>
        ))}
      </Field>
      {SWITCHES.filter((name) => filters[name]).map((name) => (
        <input key={name} type="hidden" name={name} value="1" />
      ))}
      <button type="submit" className="mm-btn min-h-[60px] flex-[1_0_150px]">
        <Icon name="search" size={20} />
        {t('home.searchButton')}
      </button>
    </form>
  )
}

type FieldProps = { name: string; label: string; value?: string; children: ReactNode }

function Field({ name, label, value = '', children }: FieldProps) {
  return (
    <label className="mm-field relative focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-(--focus)">
      <small>{label}</small>
      <select
        name={name}
        defaultValue={value}
        className="-ml-1 block w-full cursor-pointer truncate bg-transparent outline-none [&>option]:bg-surface [&>option]:text-ink"
      >
        {children}
      </select>
    </label>
  )
}
