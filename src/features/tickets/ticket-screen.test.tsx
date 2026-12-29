// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import type { BookingDetail } from '@/features/booking/queries'
import messages from '../../../messages/en.json'
import { TicketScreen } from './ticket-screen'

vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({
  getPathname: ({ href }: { href: string }) => href,
  useRouter: () => ({ push: vi.fn() }),
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const START = new Date('2027-01-09T03:00:00Z')
const BOOKING = {
  id: 'b1',
  startsAt: START,
  people: 2,
  workshop: { title: 'Kanom', house: 'Baan', district: 'Mueang', province: 'Loei' },
} as BookingDetail

const show = (now: string, checkInUrl?: string) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <TicketScreen booking={BOOKING} checkInUrl={checkInUrl} now={new Date(now)} />
    </NextIntlClientProvider>,
  )

afterEach(cleanup)

test.each([
  ['2027-01-02T03:00:00Z', /^Cancel and get a refund.*Full refund today$/],
  ['2027-01-04T03:00:00Z', /^Cancel and get a refund.*Half back today$/],
  ['2027-01-08T03:00:00Z', /^Cancel ?No refund any more$/],
])('on %s says what cancelling gives back', (now, name) => {
  show(now, 'https://muemai.test/teach/r1?booking=b1')
  expect(screen.getByRole('img', { name: messages.ticket.qr })).toBeInTheDocument()
  expect(screen.getByRole('link', { name })).toHaveAttribute('href', '/tickets/b1/cancel')
  expect(screen.getByRole('link', { name: /^Send to a friend/ })).toHaveAttribute(
    'href',
    '/tickets/b1/send',
  )
})

test('can be moved once, until 7 days before', () => {
  show('2027-01-02T03:00:00Z')
  expect(
    screen.getByRole('link', { name: /^Move to another day.*Free until 2 Jan$/ }),
  ).toHaveAttribute('href', '/tickets/b1/move')
  cleanup()
  show('2027-01-03T03:00:00Z')
  expect(screen.queryByRole('link', { name: /^Move/ })).toBeNull()
})

test('has nothing to change once the class has started, and no code when check-in is over', () => {
  show('2027-01-20T03:00:00Z')
  expect(screen.queryByText(messages.ticket.change)).toBeNull()
  expect(screen.queryByRole('img', { name: messages.ticket.qr })).toBeNull()
})
