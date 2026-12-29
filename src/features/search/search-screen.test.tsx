// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { AnchorHTMLAttributes } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import type { Filters } from './filters'
import type { SearchResult, WaysOut } from './queries'
import { SearchScreen } from './search-screen'

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string | { pathname: string; query: Record<string, string> }
  scroll?: boolean
}

vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/components/layout/tab-bar', () => ({ TabBar: () => null }))
vi.mock('@/i18n/navigation', () => ({
  getPathname: ({ href, locale }: { href: string; locale: string }) => `/${locale}${href}`,
  Link: ({ href, scroll, ...props }: LinkProps) => (
    <a
      {...props}
      data-scroll={scroll}
      href={typeof href === 'string' ? href : `${href.pathname}?${new URLSearchParams(href.query)}`}
    />
  ),
}))

const t = messages.search
// A Thursday, 10:00 in Bangkok.
const NOW = new Date('2027-01-07T03:00:00Z')
const PROVINCES = [{ value: 'Loei', name: 'Loei' }]
const RESULT: SearchResult = {
  slug: 'kanom-krok',
  title: 'Kanom krok',
  imagePath: '/x.jpg',
  imageAlt: 'Two people at a stove',
  priceSatang: 65_000,
  house: 'Baan Kanom',
  district: 'Phra Nakhon',
  province: 'Bangkok',
  latitude: null,
  longitude: null,
  startsAt: new Date('2027-01-09T03:00:00Z'),
  roundId: 'round-1',
}

const show = (
  filters: Filters,
  results: SearchResult[] = [RESULT],
  now = NOW,
  waysOut: WaysOut = {},
) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <SearchScreen
        filters={filters}
        provinces={PROVINCES}
        results={results}
        waysOut={waysOut}
        now={now}
      />
    </NextIntlClientProvider>,
  )

const hrefOf = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

afterEach(cleanup)

test('says what was searched and opens the round that was found', () => {
  show({ craft: 'cooking', province: 'Loei', when: 'weekend' })

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('1 workshop found')
  expect(screen.getByText('Cooking · Loei · 9 to 10 Jan')).toBeInTheDocument()
  expect(hrefOf('Kanom krok')).toBe('/workshops/kanom-krok?round=round-1&people=1')
})

test('on a Sunday, this weekend is one day', () => {
  show({ when: 'weekend' }, [RESULT], new Date('2027-01-10T03:00:00Z'))

  expect(screen.getByText('Anything · All of Thailand · 10 Jan')).toBeInTheDocument()
})

test('fills the form with the search and keeps the filters when it is sent', () => {
  const { container } = show({ craft: 'weaving', province: 'Loei', english: true })
  const form = container.querySelector('form')!

  expect(form).toHaveAttribute('action', '/en/workshops')
  expect(Object.fromEntries(new FormData(form))).toEqual({
    craft: 'weaving',
    province: 'Loei',
    when: '',
    english: '1',
  })
})

test('each chip turns one filter on or off', () => {
  show({ craft: 'cooking', beginner: true })

  expect(hrefOf(t.beginner)).toBe('/workshops?craft=cooking')
  expect(hrefOf('Up to ฿1,000')).toBe('/workshops?craft=cooking&beginner=1&budget=1')
  expect(screen.getByRole('link', { name: t.beginner })).toHaveAttribute('aria-current', 'true')
  expect(screen.getByRole('link', { name: t.weekends })).not.toHaveAttribute('aria-current')
})

test('suggests the other crafts only when one is chosen', () => {
  show({ craft: 'cooking' })
  const others = within(screen.getByRole('navigation', { name: messages.home.craftsLabel }))
  expect(others.getAllByRole('link')).toHaveLength(6)
  expect(others.queryByRole('link', { name: 'Cooking' })).toBeNull()

  cleanup()
  show({})
  expect(screen.queryByText(t.others)).toBeNull()
})

test('without results, offers the wider searches that find something', () => {
  show({ craft: 'cooking', province: 'Loei', when: 'week' }, [], NOW, {
    anyDay: { craft: 'cooking', province: 'Loei' },
    anyProvince: { craft: 'cooking', when: 'week' },
  })

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t.none)
  expect(screen.getByRole('heading', { name: t.emptyDay })).toBeInTheDocument()
  expect(hrefOf(t.showAnyDay)).toBe('/workshops?craft=cooking&province=Loei')
  expect(hrefOf(t.showAnyProvince)).toBe('/workshops?craft=cooking&when=week')
})

test('does not blame the day when other days have no classes either', () => {
  show({ craft: 'weaving', beginner: true, when: 'week' }, [])

  expect(screen.getByRole('heading', { name: t.empty })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: t.showAnyDay })).toBeNull()
  expect(hrefOf(t.clear)).toBe('/workshops')
})
