// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps, ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import messages from '../../../../messages/en.json'
import { CancelRoundScreen } from './cancel-round-screen'
import type { ComingRound } from './queries'
import { RoundsScreen } from './rounds-screen'

const mocks = vi.hoisted(() => ({
  openRoundAction: vi.fn(),
  changeSeatsAction: vi.fn(),
  cancelRoundAction: vi.fn(),
  replace: vi.fn(),
}))
vi.mock('./actions', () => mocks)
vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ replace: mocks.replace }),
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const t = messages.rounds
// Already 5 January in Bangkok.
const NOW = new Date('2027-01-04T18:00:00Z')
const CLASSES = [
  { id: 'kanom', title: 'Kanom', groupSize: 8, durationMinutes: 180 },
  { id: 'curry', title: 'Curry', groupSize: 6, durationMinutes: 60 },
]
const ROUND: ComingRound = {
  id: 'r1',
  title: 'Kanom',
  startsAt: new Date('2027-01-09T03:00:00Z'),
  endsAt: new Date('2027-01-09T06:00:00Z'),
  capacity: 8,
  people: 8,
  paidSatang: 520_000,
}

const show = (ui: ReactNode) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )
const showRounds = (change = {}) =>
  show(<RoundsScreen house="Baan" classes={CLASSES} rounds={[ROUND]} now={NOW} {...change} />)
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(cleanup)

test('opens a date with the seats of the chosen class', async () => {
  mocks.openRoundAction.mockResolvedValue('opened')
  showRounds()
  await userEvent.selectOptions(screen.getByLabelText(t.class), 'Curry')
  expect(screen.getByText('Class length: 1 h')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /^Thu\s*7$/ }))
  await press(t.open)

  expect(mocks.openRoundAction).toHaveBeenCalledWith({
    workshopId: 'curry',
    date: '2027-01-07',
    time: '10:00',
    capacity: '6',
  })
  expect(await screen.findByText(t.opened)).toBeInTheDocument()
})

test('says why a date could not be opened', async () => {
  mocks.openRoundAction.mockResolvedValueOnce('overlap').mockRejectedValueOnce(new Error('offline'))
  showRounds()
  await press(t.open)
  expect(await screen.findByText(t.error_overlap)).toBeInTheDocument()
  await press(t.open)
  expect(await screen.findByText(t.error_failed)).toBeInTheDocument()
})

test('needs an open class first', () => {
  showRounds({ classes: [], rounds: [] })
  expect(screen.getByText(t.noClasses)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: t.open })).toBeNull()

  cleanup()
  showRounds({ rounds: [] })
  expect(screen.getByText(t.none)).toBeInTheDocument()
})

test('changes the seats of a full date', async () => {
  mocks.changeSeatsAction
    .mockResolvedValueOnce({ status: 'tooFew', taken: 8 })
    .mockResolvedValueOnce('invalid')
    .mockResolvedValueOnce({ status: 'gone' })
    .mockResolvedValueOnce({ status: 'changed' })
  showRounds()
  expect(screen.getByText(t.full)).toBeInTheDocument()
  await press('Change seats: Sat 9 Jan')
  await press(t.save)
  expect(mocks.changeSeatsAction).toHaveBeenCalledWith({ roundId: 'r1', capacity: '8' })
  expect(await screen.findByText('8 people have booked or are paying')).toBeInTheDocument()
  await press(t.save)
  expect(await screen.findByText(t.error_invalid)).toBeInTheDocument()
  await press(t.save)
  expect(await screen.findByText(t.error_gone)).toBeInTheDocument()
  await press(t.save)
  expect(await screen.findByRole('button', { name: /^Change seats/ })).toBeInTheDocument()
})

test('cancels a date with a reason for the people who booked', async () => {
  mocks.cancelRoundAction.mockResolvedValueOnce('failed').mockResolvedValueOnce('cancelled')
  show(<CancelRoundScreen round={ROUND} />)
  expect(screen.getByText('฿5,200')).toBeInTheDocument()

  await press(t.cancelAndRefund)
  expect(screen.getByText(t.needReason)).toBeInTheDocument()
  expect(document.activeElement).toBe(screen.getByLabelText(t.reason))
  expect(mocks.cancelRoundAction).not.toHaveBeenCalled()

  await userEvent.type(screen.getByLabelText(t.reason), 'I am ill')
  await press(t.cancelAndRefund)
  expect(await screen.findByText(t.error_failed)).toBeInTheDocument()
  await press(t.cancelAndRefund)
  expect(mocks.cancelRoundAction).toHaveBeenCalledWith({ roundId: 'r1', reason: 'I am ill' })
  expect(mocks.replace).toHaveBeenCalledWith('/teach/rounds')
})

test('asks for a reason when someone books at the last moment', async () => {
  mocks.cancelRoundAction.mockResolvedValue('needReason')
  show(<CancelRoundScreen round={{ ...ROUND, people: 0, paidSatang: 0 }} />)
  expect(screen.queryByLabelText(t.reason)).toBeNull()
  await press(t.cancel)
  expect(await screen.findByLabelText(t.reason)).toBeInTheDocument()
})
