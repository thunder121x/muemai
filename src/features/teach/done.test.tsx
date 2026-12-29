// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { DoneScreen } from './done-screen'
import type { Attendance } from './queries'

const mocks = vi.hoisted(() => ({
  finishClassAction: vi.fn(),
  router: { push: vi.fn(), replace: vi.fn() },
}))
vi.mock('./actions', () => mocks)
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => mocks.router,
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const t = messages.teach
const round = (isPresent: boolean, isGuestPresent: boolean): Attendance => ({
  id: 'r1',
  title: 'Kanom',
  craft: 'cooking',
  startsAt: new Date('2027-01-09T03:00:00Z'),
  endsAt: new Date('2027-01-09T06:00:00Z'),
  finishedAt: null,
  isOpen: true,
  isColorGiven: false,
  canFinish: true,
  bookings: [
    {
      id: 'b1',
      name: 'Fah',
      fullName: 'Fah Jaidee',
      phone: '0812345678',
      people: 2,
      note: null,
      isPresent,
      guests: [{ position: 2, name: 'Ton', phone: null, isPresent: isGuestPresent }],
    },
  ],
})
const show = (shown: Attendance) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <DoneScreen round={shown} />
    </NextIntlClientProvider>,
  )

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

test('gives out the color, then goes back to today', async () => {
  mocks.finishClassAction.mockResolvedValueOnce('failed').mockResolvedValueOnce('finished')
  show(round(true, true))
  expect(screen.getByText('Kanom: 2 people came')).toBeVisible()
  expect(screen.getByText(t.color.cooking)).toBeVisible()

  await userEvent.click(screen.getByRole('button', { name: t.giveColor }))
  expect(await screen.findByRole('alert')).toHaveTextContent(t.finish_failed)
  await userEvent.click(screen.getByRole('button', { name: t.giveColor }))
  expect(mocks.finishClassAction).toHaveBeenLastCalledWith({ roundId: 'r1' })
  expect(mocks.router.replace).toHaveBeenCalledWith('/teach')
})

test('asks to log in again when needed', async () => {
  mocks.finishClassAction.mockResolvedValue('signedOut')
  show(round(true, false))
  await userEvent.click(screen.getByRole('button', { name: t.giveColor }))
  expect(mocks.router.push).toHaveBeenCalledWith('/login?next=%2Fteach%2Fr1%2Fdone')
})

test('promises a color only to people with a hand here, and nothing when nobody came', () => {
  show(round(false, true))
  expect(screen.queryByText(t.color.cooking)).toBeNull()
  expect(screen.getByRole('button', { name: t.giveColor })).toBeVisible()

  cleanup()
  show(round(false, false))
  expect(screen.getByText(t.finish_nobody)).toBeVisible()
  expect(screen.queryByRole('button')).toBeNull()
})
