// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { BeginnerWorkshops } from './beginner-workshops'
import type { WorkshopSummary } from './queries'

const getUpcoming = vi.hoisted(() => vi.fn())

vi.mock('./queries', () => ({ getUpcomingBeginnerWorkshops: getUpcoming }))
vi.mock('next-intl/server', () => ({
  getLocale: async () => 'en',
  getTranslations: async () => (key: keyof typeof messages.home) => messages.home[key],
}))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

const workshop: WorkshopSummary = {
  slug: 'kanom-krok',
  title: 'Kanom krok',
  imagePath: '/brand/photos/kanom-krok.jpg',
  imageAlt: 'Two people at a stove',
  priceSatang: 65_000,
  house: 'Baan Kanom',
  district: 'Phra Nakhon',
  province: 'Bangkok',
  startsAt: new Date('2027-01-09T03:00:00Z'),
}

const show = async () =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {await BeginnerWorkshops()}
    </NextIntlClientProvider>,
  )

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('shows what, where, when and how much', async () => {
  getUpcoming.mockResolvedValue([workshop])

  await show()

  expect(screen.getByRole('link', { name: 'Kanom krok' })).toHaveAttribute(
    'href',
    '/workshops/kanom-krok',
  )
  expect(screen.getByRole('img', { name: 'Two people at a stove' })).toBeVisible()
  expect(screen.getByText('฿650')).toBeVisible()
  expect(screen.getByText('Sat 9 Jan, 10:00')).toBeVisible()
})

test('says so when there are no classes', async () => {
  getUpcoming.mockResolvedValue([])

  await show()

  expect(screen.getByText(messages.home.beginnerEmpty)).toBeVisible()
})

test('shows a different message, and logs the cause, when the database fails', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  getUpcoming.mockRejectedValue(new Error('connection refused'))

  await show()

  expect(screen.getByText(messages.home.beginnerError)).toBeVisible()
  expect(log).toHaveBeenCalled()
})
