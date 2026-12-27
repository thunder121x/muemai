// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { HouseScreen } from './house-screen'
import type { House } from './queries'

vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="#link">{children}</a>,
}))

const t = messages.house
const HOUSE: House = {
  name: 'Baan Kanom',
  district: 'Phra Nakhon',
  province: 'Bangkok',
  story: 'We still light the same stove.',
  teachesInEnglish: true,
  groupSize: 8,
  isSoloFriendly: true,
  classes: [
    {
      slug: 'kanom-krok',
      title: 'Kanom krok',
      imagePath: '/x.jpg',
      imageAlt: 'Two people at a stove',
      priceSatang: 65_000,
      house: 'Baan Kanom',
      district: 'Phra Nakhon',
      province: 'Bangkok',
      startsAt: new Date('2027-01-09T03:00:00Z'),
      roundId: 'round-1',
    },
  ],
}

const show = (change: Partial<House> = {}) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <HouseScreen house={{ ...HOUSE, ...change }} />
    </NextIntlClientProvider>,
  )

const getFacts = () => screen.getAllByRole('listitem').map(({ textContent }) => textContent)

afterEach(cleanup)

test('tells who teaches, for how many, and what they teach', () => {
  show()

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Baan Kanom')
  expect(screen.getByText(HOUSE.story)).toBeInTheDocument()
  expect(getFacts()).toEqual(['8people at most', 'Solois fine', 'Thai, Englishtaught in'])
  expect(screen.getByRole('link', { name: 'Kanom krok' })).toBeInTheDocument()
})

test('leaves out what is not known or not true', () => {
  show({ story: '', groupSize: null, isSoloFriendly: false, teachesInEnglish: false, classes: [] })

  expect(screen.queryByText(t.storyTitle)).toBeNull()
  expect(getFacts()).toEqual(['Thaitaught in'])
  expect(screen.getByText(t.noClasses)).toBeInTheDocument()
})
