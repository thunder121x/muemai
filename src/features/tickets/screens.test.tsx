// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps, ReactNode } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { BookingDetail } from '@/features/booking/queries'
import messages from '../../../messages/en.json'
import { CancelScreen } from './cancel-screen'
import { CancelledScreen } from './cancelled-screen'
import type { Ticket } from './queries'
import { TicketsScreen } from './tickets-screen'

vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/components/layout/tab-bar', () => ({ TabBar: () => null }))
vi.mock('./actions', () => ({ cancelTicket: vi.fn() }))
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({}),
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const NOW = new Date('2027-01-04T03:00:00Z')
const WORKSHOP: Ticket['workshop'] = {
  slug: 'kanom',
  craft: 'cooking',
  title: 'Kanom',
  imagePath: '/x.jpg',
  imageAlt: 'Photo',
  house: 'Baan',
  district: 'Mueang',
  province: 'Loei',
}

const ticket = (startsAt: string, change: Partial<Ticket> = {}): Ticket => ({
  id: startsAt,
  people: 2,
  status: 'confirmed',
  refundSatang: null,
  canReview: false,
  isClassCancelled: false,
  cancelReason: null,
  isPaidByOther: false,
  startsAt: new Date(startsAt),
  workshop: WORKSHOP,
  ...change,
})

const show = (ui: ReactNode) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )

afterEach(cleanup)

describe('TicketsScreen', () => {
  test('counts the days by the calendar in Thailand', () => {
    const upcoming = [
      ticket('2027-01-04T10:00:00Z'),
      // Still 4 January in London, already the 5th in Bangkok.
      ticket('2027-01-04T17:30:00Z'),
      ticket('2027-01-09T03:00:00Z'),
    ]
    show(<TicketsScreen upcoming={upcoming} past={[]} sent={[]} cancelled={[]} now={NOW} />)

    expect(screen.getByText('3 classes coming up')).toBeVisible()
    for (const text of ['Today', 'Tomorrow', 'In 5 days']) {
      expect(screen.getByText(text)).toBeVisible()
    }
  })

  test('can’t be cancelled or sent once the class has started', () => {
    show(
      <TicketsScreen
        upcoming={[ticket('2027-01-04T02:00:00Z')]}
        past={[]}
        sent={[]}
        cancelled={[]}
        now={NOW}
      />,
    )

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['View ticket'])
  })

  test('asks for a review only after a class that can be reviewed', () => {
    const past = [
      ticket('2027-01-02T03:00:00Z', { id: 'a', canReview: true }),
      ticket('2027-01-01T03:00:00Z', { id: 'b' }),
    ]
    show(<TicketsScreen upcoming={[]} past={past} sent={[]} cancelled={[]} now={NOW} />)

    expect(screen.getByRole('link', { name: 'Write a review: Kanom' })).toHaveAttribute(
      'href',
      '/tickets/a/review',
    )
    expect(screen.getAllByRole('link', { name: /Write a review/ })).toHaveLength(1)
    expect(screen.queryByText(messages.teach.entryHint)).toBeNull()
  })

  test('shows teachers the way to their classes', () => {
    show(
      <TicketsScreen upcoming={[]} past={[]} sent={[]} cancelled={[]} now={NOW} ownHouse="Baan" />,
    )

    expect(screen.getByRole('link', { name: /You teach at Baan/ })).toHaveAttribute(
      'href',
      '/teach',
    )
  })

  test('says why the teacher cancelled, and who gets the money', () => {
    const change = { status: 'cancelled', refundSatang: 130_000, isClassCancelled: true } as const
    const cancelled = [
      ticket('2027-01-09T03:00:00Z', { ...change, cancelReason: 'Teacher is ill' }),
      ticket('2027-01-10T03:00:00Z', { ...change, isPaidByOther: true }),
    ]
    show(<TicketsScreen upcoming={[]} past={[]} sent={[]} cancelled={cancelled} now={NOW} />)

    expect(screen.getByText('Baan says: Teacher is ill')).toBeVisible()
    expect(screen.getByText('You get all of it back: ฿1,300')).toBeVisible()
    expect(screen.getByText('The person who paid gets all of it back: ฿1,300')).toBeVisible()
    expect(screen.queryByText(messages.tickets.emptyTitle)).toBeNull()
  })

  test('tells the person who paid what happened to a ticket they sent', () => {
    const start = '2027-01-09T03:00:00Z'
    const sent = [
      ticket(start, { id: 'a' }),
      ticket(start, { id: 'b', status: 'cancelled', refundSatang: 65_000 }),
      ticket(start, { id: 'c', status: 'cancelled', refundSatang: 0 }),
      ticket(start, {
        id: 'd',
        status: 'cancelled',
        refundSatang: 90_000,
        isClassCancelled: true,
      }),
    ]
    show(<TicketsScreen upcoming={[]} past={[]} sent={sent} cancelled={[]} now={NOW} />)

    expect(screen.getByText(/We’re sending ฿650 back to you/)).toBeVisible()
    expect(screen.getByText(messages.tickets.sentCancelled)).toBeVisible()
    expect(screen.getByText(/The teacher cancelled this date.*฿900/)).toBeVisible()
    expect(screen.getByRole('heading', { name: messages.tickets.emptyTitle })).toBeVisible()
  })
})

describe('cancelling', () => {
  const booking = (change: Partial<BookingDetail>) =>
    ({
      id: 'b1',
      people: 2,
      priceSatang: 65_000,
      startsAt: new Date('2027-01-08T03:00:00Z'),
      workshop: WORKSHOP,
      isPaidByOther: false,
      refundSatang: null,
      ...change,
    }) as BookingDetail

  test.each([
    [false, messages.cancel.result.half, messages.cancel.refund, messages.cancel.submit],
    [true, messages.cancel.resultGift.half, messages.cancel.refundGift, messages.cancel.submitGift],
  ])('says who gets the money (paid by a friend: %s)', (isPaidByOther, title, label, button) => {
    show(<CancelScreen booking={booking({ isPaidByOther })} now={NOW} />)

    expect(screen.getByRole('heading', { name: title })).toBeVisible()
    expect(screen.getByText(label).nextSibling).toHaveTextContent('฿650')
    expect(screen.getByRole('button', { name: button })).toBeVisible()
  })

  test.each([
    [{ refundSatang: 65_000 }, 'We’re sending ฿650 back to you'],
    [
      { refundSatang: 65_000, isPaidByOther: true },
      'We’re sending ฿650 back to the person who paid',
    ],
    [{ refundSatang: 0 }, messages.cancel.doneNoRefund],
  ])('afterwards, %j reads "%s"', (change, text) => {
    show(<CancelledScreen booking={booking(change)} />)

    expect(screen.getByText(text)).toBeVisible()
    expect(screen.getByRole('heading', { name: messages.cancel.doneTitle })).toHaveFocus()
  })
})
