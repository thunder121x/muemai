// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps, ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { AttendanceScreen } from './attendance-screen'
import type { Attendance, TeachingRound } from './queries'
import { TeachScreen } from './teach-screen'

const { setAttendance, push } = vi.hoisted(() => ({ setAttendance: vi.fn(), push: vi.fn() }))

vi.mock('./actions', () => ({ setAttendance }))
vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => '/teach/r1',
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const t = messages.teach
const ROUND: Attendance = {
  id: 'r1',
  title: 'Kanom',
  craft: 'cooking',
  startsAt: new Date('2027-01-09T03:00:00Z'),
  endsAt: new Date('2027-01-09T06:00:00Z'),
  finishedAt: null,
  isOpen: true,
  isColorGiven: false,
  canFinish: false,
  bookings: [
    {
      id: 'b1',
      name: 'Fah',
      fullName: 'Fah Jaidee',
      phone: '0812345678',
      people: 2,
      note: 'No nuts',
      isPresent: true,
      guests: [{ position: 2, name: 'Ton', phone: null, isPresent: false }],
    },
  ],
}

const show = (ui: ReactNode) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )

beforeEach(() => setAttendance.mockReset())
afterEach(cleanup)

test('lists everyone, with a note and only the phone numbers there are', () => {
  show(<AttendanceScreen round={ROUND} />)

  expect(screen.getByRole('meter', { name: '1 of 2 here' })).toBeInTheDocument()
  expect(screen.getByText('No nuts')).toBeInTheDocument()
  expect(screen.getByText('With Fah')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Call Fah Jaidee' })).toHaveAttribute(
    'href',
    'tel:0812345678',
  )
  expect(screen.queryByRole('link', { name: 'Call Ton' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Here: Fah Jaidee' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('checks in a guest, and says so when it could not be saved', async () => {
  setAttendance.mockResolvedValueOnce('gone').mockResolvedValueOnce('signedOut')
  show(<AttendanceScreen round={ROUND} />)

  await userEvent.click(screen.getByRole('button', { name: 'Check in: Ton' }))

  expect(setAttendance).toHaveBeenCalledWith({ bookingId: 'b1', position: 2, isPresent: true })
  expect(await screen.findByRole('alert')).toHaveTextContent(t.gone)

  // The button goes back a moment after the message appears.
  await userEvent.click(await screen.findByRole('button', { name: 'Check in: Ton' }))
  expect(push).toHaveBeenCalledWith('/login?next=%2Fteach%2Fr1')
})

test('puts a scanned ticket first, and says when it is not in this class', () => {
  const other = { ...ROUND.bookings[0]!, id: 'b2', name: 'Nok', fullName: 'Nok Jaidee', guests: [] }
  const round = { ...ROUND, bookings: [...ROUND.bookings, other] }
  show(<AttendanceScreen round={round} scannedId="b2" />)
  expect(screen.getByRole('heading', { name: t.scanned })).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Nok Jaidee')
  expect(screen.getAllByRole('listitem')).toHaveLength(3)

  cleanup()
  show(<AttendanceScreen round={round} scannedId="gone" />)
  expect(screen.getByRole('alert')).toHaveTextContent(t.notInClass)
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
})

test('can be finished once it has started, and says when it is', () => {
  show(<AttendanceScreen round={{ ...ROUND, canFinish: true }} />)
  expect(screen.getByRole('link', { name: t.finish })).toHaveAttribute('href', '/teach/r1/done')

  cleanup()
  show(<AttendanceScreen round={{ ...ROUND, isColorGiven: true }} />)
  expect(screen.queryByRole('link', { name: t.finish })).toBeNull()
  expect(screen.getByText(t.colorGiven)).toBeInTheDocument()
})

test('has no check-in buttons before it opens, and says when nobody booked', () => {
  show(<AttendanceScreen round={{ ...ROUND, isOpen: false }} />)
  expect(screen.getByText(t.opens)).toBeInTheDocument()
  expect(screen.queryByRole('button')).toBeNull()

  cleanup()
  show(<AttendanceScreen round={{ ...ROUND, bookings: [] }} />)
  expect(screen.getByText(t.nobody)).toBeInTheDocument()
  expect(screen.queryByRole('meter')).toBeNull()
})

test('sorts classes into today, just taught and coming up', () => {
  const round = (id: string, start: string): TeachingRound => ({
    id,
    title: `Class ${id}`,
    craft: 'cooking',
    startsAt: new Date(start),
    endsAt: new Date(new Date(start).getTime() + 10_800_000),
    finishedAt: null,
    capacity: 8,
    people: 6,
  })
  const now = new Date('2027-01-09T02:00:00Z')
  const rounds = [
    round('old', '2027-01-08T03:00:00Z'),
    round('today', '2027-01-09T03:00:00Z'),
    // 17:30 in London is already tomorrow in Bangkok.
    round('next', '2027-01-09T17:30:00Z'),
  ]
  show(<TeachScreen house="Baan" waitingReviews={0} rounds={rounds} now={now} />)

  expect(screen.getAllByRole('heading').map(({ textContent }) => textContent)).toEqual([
    t.today,
    'Class today',
    t.recent,
    t.coming,
  ])
  expect(screen.getByRole('link', { name: 'See the list: Class today' })).toHaveAttribute(
    'href',
    '/teach/today',
  )

  cleanup()
  const evening = new Date('2027-01-09T07:00:00Z')
  show(<TeachScreen house="Baan" waitingReviews={0} rounds={[rounds[1]!]} now={evening} />)
  // Over, but it was today, and people can still be checked in.
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t.today)

  cleanup()
  show(<TeachScreen house="Baan" waitingReviews={0} rounds={[]} now={now} />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t.noToday)
  expect(screen.getByText(t.noRounds)).toBeInTheDocument()
})

test('leads to reviews that wait for an answer', () => {
  show(<TeachScreen house="Baan" rounds={[]} waitingReviews={2} now={new Date()} />)
  expect(screen.getByRole('link', { name: /^2 new reviews/ })).toHaveAttribute(
    'href',
    '/teach/house',
  )
})
