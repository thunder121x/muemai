// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { Countdown } from './countdown'
import { GuestsForm } from './guests-form'

const mocks = vi.hoisted(() => ({
  submitGuests: vi.fn(),
  router: { push: vi.fn(), refresh: vi.fn() },
}))

vi.mock('./actions', () => ({ submitGuests: mocks.submitGuests }))
vi.mock('@/i18n/navigation', () => ({ useRouter: () => mocks.router }))

const show = (ui: ReactNode) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )

beforeEach(() => vi.resetAllMocks())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('GuestsForm', () => {
  const showForm = (guests = [{ name: '', phone: '' }]) =>
    show(
      <GuestsForm
        bookingId="b1"
        defaultValues={{ guests, note: '' }}
        total="฿1,300"
        booker={null}
        summary={null}
      />,
    )
  /** The panel and the bar each have one. CSS shows one of them. */
  const submit = () => userEvent.click(screen.getAllByRole('button', { name: 'Go to payment' })[0]!)

  test('needs a name for each guest, but not a phone number', async () => {
    showForm()

    await submit()

    expect(await screen.findByText(messages.errors.required)).toBeVisible()
    expect(mocks.submitGuests).not.toHaveBeenCalled()
  })

  test('saves and moves on to payment', async () => {
    mocks.submitGuests.mockResolvedValue('saved')
    showForm()

    await userEvent.type(screen.getByLabelText('Name'), 'Nok')
    await submit()

    expect(mocks.submitGuests).toHaveBeenCalledWith('b1', {
      guests: [{ name: 'Nok', phone: '' }],
      note: '',
    })
    expect(mocks.router.push).toHaveBeenCalledWith('/checkout/b1/pay')
  })

  test('shows the page again when the time ran out while typing', async () => {
    mocks.submitGuests.mockResolvedValue('expired')
    showForm([])

    await submit()

    expect(mocks.router.refresh).toHaveBeenCalled()
    expect(mocks.router.push).not.toHaveBeenCalled()
  })

  test('explains a lost connection', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.submitGuests.mockRejectedValue(new TypeError('Failed to fetch'))
    showForm([])

    await submit()

    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent(messages.errors.guestsFailed)
  })
})

describe('Countdown', () => {
  test('counts down, then asks for the page', () => {
    vi.useFakeTimers()
    show(<Countdown secondsLeft={61} />)
    expect(screen.getByRole('timer')).toHaveTextContent('1:01')

    act(() => vi.advanceTimersByTime(2000))
    expect(screen.getByRole('timer')).toHaveTextContent('0:59')
    // Once on arrival: the page may come from the browser's history, with an old time.
    expect(mocks.router.refresh).toHaveBeenCalledTimes(1)

    act(() => vi.advanceTimersByTime(120_000))
    expect(screen.getByRole('timer')).toHaveTextContent('0:00')
    expect(mocks.router.refresh).toHaveBeenCalledTimes(2)
  })
})
