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
  payForBooking: vi.fn(),
  payWithWallet: vi.fn(),
  topUpWallet: vi.fn(),
  router: { push: vi.fn(), refresh: vi.fn() },
}))

vi.mock('./actions', () => ({ submitGuests: mocks.submitGuests }))
vi.mock('@/features/payment/actions', () => ({ payForBooking: mocks.payForBooking }))
vi.mock('@/features/wallet/actions', () => ({
  payWithWallet: mocks.payWithWallet,
  topUpWallet: mocks.topUpWallet,
}))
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
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('GuestsForm', () => {
  const showForm = (guests = [{ name: '', phone: '' }], balanceSatang = 0, isWalletFirst = false) =>
    show(
      <GuestsForm
        bookingId="b1"
        defaultValues={{ guests, note: '' }}
        totalSatang={130_000}
        balanceSatang={balanceSatang}
        isWalletFirst={isWalletFirst}
        booker={null}
        summary={null}
      />,
    )
  /** The panel and the bar each have one. CSS shows one of them. */
  const submit = (name = 'Go to payment') =>
    userEvent.click(screen.getAllByRole('button', { name })[0]!)

  test('needs a name for each guest, but not a phone number', async () => {
    showForm()

    await submit()

    expect(await screen.findByText(messages.errors.required)).toBeVisible()
    expect(mocks.submitGuests).not.toHaveBeenCalled()
  })

  test('saves, then opens Stripe’s payment page', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { assign })
    mocks.submitGuests.mockResolvedValue('saved')
    mocks.payForBooking.mockResolvedValue({ status: 'pay', url: 'https://stripe.test/pay' })
    showForm()

    await userEvent.type(screen.getByLabelText('Name'), 'Nok')
    await submit()

    expect(mocks.submitGuests).toHaveBeenCalledWith('b1', {
      guests: [{ name: 'Nok', phone: '' }],
      note: '',
    })
    expect(mocks.payForBooking).toHaveBeenCalledWith('b1')
    expect(assign).toHaveBeenCalledWith('https://stripe.test/pay')
  })

  test.each([
    ['failed', messages.errors.payFailed],
    ['unavailable', messages.errors.payUnavailable],
  ])('explains when paying is %s', async (status, text) => {
    mocks.submitGuests.mockResolvedValue('saved')
    mocks.payForBooking.mockResolvedValue({ status })
    showForm([])

    await submit()

    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent(text)
  })

  test('gives the test card only when Stripe’s page comes next', async () => {
    showForm([], 200_000)
    expect(screen.queryByText('4242 4242 4242 4242')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /^Card/ }))
    expect(screen.getByText('4242 4242 4242 4242')).toBeVisible()
  })

  test('pays from the wallet when there is enough', async () => {
    mocks.submitGuests.mockResolvedValue('saved')
    mocks.payWithWallet.mockResolvedValueOnce('changed').mockResolvedValueOnce('paid')
    showForm([], 130_000)
    await submit('Pay ฿1,300')
    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent(messages.errors.walletFailed)
    await submit('Pay ฿1,300')
    expect(mocks.payWithWallet).toHaveBeenCalledWith('b1')
    expect(mocks.router.refresh).toHaveBeenCalled()
    expect(mocks.payForBooking).not.toHaveBeenCalled()
  })

  test('adds what is missing, on Stripe’s page', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { assign })
    mocks.submitGuests.mockResolvedValue('saved')
    mocks.topUpWallet.mockResolvedValue({ status: 'pay', url: 'https://stripe.test/pay' })
    showForm([], 90_000, true)
    expect(screen.getByRole('status')).toHaveTextContent('You need ฿400 more')
    expect(screen.queryByRole('button', { name: '฿300' })).toBeNull()

    await submit('Add ฿750')
    expect(mocks.topUpWallet).toHaveBeenCalledWith({ amountSatang: 75_000, bookingId: 'b1' })
    expect(assign).toHaveBeenCalledWith('https://stripe.test/pay')
    await userEvent.click(screen.getByRole('button', { name: /^Card/ }))
    expect(screen.getAllByRole('button', { name: 'Go to payment' })).toHaveLength(2)
  })

  test.each(['paid', 'expired'])('shows the page again when the booking is %s', async (status) => {
    mocks.submitGuests.mockResolvedValue('saved')
    mocks.payForBooking.mockResolvedValue({ status })
    showForm([])

    await submit()

    expect(mocks.router.refresh).toHaveBeenCalled()
  })

  test('asks to log in again when the session ended before paying', async () => {
    mocks.submitGuests.mockResolvedValue('saved')
    mocks.payForBooking.mockResolvedValue({ status: 'signedOut' })
    showForm([])

    await submit()

    expect(mocks.router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/login\?next=/))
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
