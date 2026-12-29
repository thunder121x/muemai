// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import type { HouseReviews } from './queries'
import { ReviewsScreen } from './reviews-screen'

vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({ Link: (props: ComponentProps<'a'>) => <a {...props} /> }))

const show = (summary: HouseReviews['summary'], reviews: HouseReviews['reviews']) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ReviewsScreen slug="baan" name="Baan Kanom" summary={summary} reviews={reviews} />
    </NextIntlClientProvider>,
  )

afterEach(cleanup)

test('names the house and says when older reviews are left out', () => {
  const review = {
    id: 'r1',
    rating: 5,
    tags: [],
    body: 'Lovely',
    reply: 'Come back soon',
    photos: [{ path: '/photos/a.webp', alt: 'A clay cup' }],
    name: 'Fah',
    people: 2,
    startsAt: new Date('2026-12-19T03:00:00Z'),
  }
  show({ count: 2, average: 4.5, ratings: [{ rating: 5, count: 2 }], tags: [] }, [review])

  expect(screen.getByText('Baan Kanom')).toBeInTheDocument()
  expect(screen.getByText('Baan Kanom replied')).toBeInTheDocument()
  expect(screen.getByText('Come back soon')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'A clay cup' })).toHaveAttribute('href', '/photos/a.webp')
  expect(screen.getByText('2 reviews')).toBeInTheDocument()
  expect(screen.getByText('Showing the latest 1 reviews')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/houses/baan')
})

test('says so when there are no reviews', () => {
  show({ count: 0, average: 0, ratings: [], tags: [] }, [])

  expect(screen.getByText(messages.review.none)).toBeInTheDocument()
})
