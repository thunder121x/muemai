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
  slug: 'baan-kanom',
  summary: { count: 0, average: 0, ratings: [], tags: [] },
  reviews: [],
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
      latitude: null,
      longitude: null,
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

const REVIEW: House['reviews'][number] = {
  id: 'r1',
  rating: 4,
  tags: ['patient'],
  body: '',
  reply: null,
  photos: [],
  name: 'Fah',
  people: 1,
  startsAt: new Date('2026-12-19T03:00:00Z'),
}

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

test('shows ratings only once there are reviews', () => {
  show()
  expect(screen.getByText(messages.review.none)).toBeInTheDocument()
  expect(screen.queryByText(/from \d+ who went/)).toBeNull()

  cleanup()
  const summary: House['summary'] = {
    count: 6,
    average: 4.25,
    ratings: [{ rating: 4, count: 6 }],
    tags: [{ tag: 'patient', count: 6 }],
  }
  show({ summary, reviews: [REVIEW] })
  expect(screen.getAllByText('4.3 from 6 who went')).toHaveLength(2)
  expect(screen.getByText('Fah, went alone on 19 Dec')).toBeInTheDocument()
  // Without words of their own, the things they liked stand in.
  expect(screen.getByText('Patient teacher')).toBeInTheDocument()
  expect(screen.getByText('Patient teacher 6')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: messages.review.all })).toBeInTheDocument()
})
