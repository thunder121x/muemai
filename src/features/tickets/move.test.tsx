// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { BookingDetail } from '@/features/booking/queries'
import messages from '../../../messages/en.json'
import { canMove } from './can-move'
import { MoveScreen } from './move-screen'

const mocks = vi.hoisted(() => ({
  moveTicket: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}))
vi.mock('./actions', () => mocks)
vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => mocks,
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const t = messages.move
const NOW = new Date('2027-01-01T03:00:00Z')
const startsAt = new Date('2027-01-09T03:00:00Z')
const booking = {
  id: 'b1',
  startsAt,
  people: 2,
  workshop: { title: 'Kanom', imagePath: '/x.jpg' },
} as BookingDetail
const round = (id: string, day: number, seatsTaken: number) => ({
  id,
  startsAt: new Date(`2027-01-${String(day).padStart(2, '0')}T03:00:00Z`),
  endsAt: new Date(`2027-01-${String(day).padStart(2, '0')}T06:00:00Z`),
  capacity: 8,
  seatsTaken,
})
const show = (
  rounds = [round('r1', 16, 8), round('r2', 17, 7), round('r3', 23, 2)],
  isPaidByOther = false,
) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <MoveScreen booking={{ ...booking, isPaidByOther }} rounds={rounds} now={NOW} />
    </NextIntlClientProvider>,
  )
const choose = () => userEvent.click(screen.getByRole('button', { name: /23 Jan.*6 seats left/ }))
// The button has another name until the attempt before is over.
const submit = async () =>
  userEvent.click(await screen.findByRole('button', { name: /^Move to .*23 Jan/ }))

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

test('moves to a day with enough seats, once one is chosen', async () => {
  mocks.moveTicket.mockResolvedValue('moved')
  show()
  expect(screen.getByRole('button', { name: /16 Jan.*Full/ })).toBeDisabled()
  expect(screen.getByRole('button', { name: /17 Jan.*1 seat left, not enough/ })).toBeDisabled()
  expect(screen.getByRole('button', { name: t.choose })).toBeDisabled()

  await choose()
  await submit()
  expect(mocks.moveTicket).toHaveBeenCalledWith({ bookingId: 'b1', roundId: 'r3' })
  expect(mocks.replace).toHaveBeenCalledWith('/tickets/b1')
})

test('says why it did not work', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.moveTicket
    .mockResolvedValueOnce('gone')
    .mockResolvedValueOnce('full')
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce('signedOut')
  show()
  await choose()
  await submit()
  expect(await screen.findByText(t.gone)).toBeVisible()
  await submit()
  expect(await screen.findByText(t.full)).toBeVisible()
  expect(mocks.refresh).toHaveBeenCalledTimes(2)
  await submit()
  expect(await screen.findByText(t.failed)).toBeVisible()
  await submit()
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/login?next=%2Ftickets%2Fb1%2Fmove'))
})

test('says what a soon day does to the refund, and whose refund it is', () => {
  show([round('r1', 5, 0), round('r2', 3, 0), round('r3', 20, 0)], true)
  expect(screen.getByRole('button', { name: /5 Jan.*8 seats left · half back/ })).toBeEnabled()
  expect(screen.getByRole('button', { name: /3 Jan.*8 seats left · no refund/ })).toBeEnabled()
  expect(screen.getByRole('button', { name: /20 Jan.*8 seats left$/ })).toBeEnabled()
  expect(screen.getByText(t.rulesGift)).toBeVisible()
})

test('without a day that fits, the old one stays', () => {
  show([round('r1', 16, 8)])
  expect(screen.getByText(t.noDates)).toBeVisible()
  expect(screen.getByRole('link', { name: t.keep })).toHaveAttribute('href', '/tickets/b1')
})

test.each([
  ['2027-01-02T16:59:00Z', null, true],
  ['2027-01-02T17:00:00Z', null, false],
  ['2026-12-20T03:00:00Z', new Date(), false],
])('at %s, moved %s: %s', (now, movedAt, expected) => {
  expect(canMove({ movedAt, startsAt }, new Date(now))).toBe(expected)
})
