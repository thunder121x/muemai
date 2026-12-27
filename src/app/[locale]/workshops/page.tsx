import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { getSession } from '@/features/auth/session'
import { readFilters } from '@/features/search/filters'
import { getProvinces, getWaysOut, searchWorkshops } from '@/features/search/queries'
import { SearchScreen } from '@/features/search/search-screen'

type SearchPageProps = { searchParams: Promise<Record<string, unknown>> }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('search')
  return { title: t('title') }
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const [locale, query, session] = await Promise.all([getLocale(), searchParams, getSession()])
  const provinces = await getProvinces(locale)
  const asked = readFilters(query)
  // A province without workshops is not in the form, so it is left out like any unknown value.
  const isKnown = provinces.some(({ value }) => value === asked.province)
  const filters = isKnown ? asked : { ...asked, province: undefined }

  const options = { now: new Date(), userId: session?.user.id }
  const results = await searchWorkshops(filters, locale, options)
  const waysOut = results.length === 0 ? await getWaysOut(filters, locale, options) : {}
  return (
    <SearchScreen
      filters={filters}
      provinces={provinces}
      results={results}
      waysOut={waysOut}
      now={options.now}
    />
  )
}
