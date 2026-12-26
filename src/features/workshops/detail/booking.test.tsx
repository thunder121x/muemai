// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTranslator, NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import messages from '../../../../messages/en.json'
import { BookingBar } from './booking-bar'
import { BookingPanel } from './booking-panel'
import { BookingProvider, type InitialChoice } from './booking-provider'
import { RefundSteps } from './refund-steps'
import { toRoundOptions } from './round-options'
import { RoundTime } from './round-time'

const mocks = vi.hoisted(() => ({
  startBooking: vi.fn(),
  router: { push: vi.fn(), refresh: vi.fn() },
}))

vi.mock('@/features/booking/actions', () => ({ startBooking: mocks.startBooking }))
vi.mock('@/i18n/navigation', () => ({ useRouter: () => mocks.router }))

const NOW = new Date('2027-01-01T03:00:00Z')
const ROUNDS = [
  {
    id: 'r1',
    startsAt: '2027-01-09T03:00:00Z',
    endsAt: '2027-01-09T06:00:00Z',
    capacity: 3,
    seatsTaken: 0,
  },
  {
    id: 'r2',
    startsAt: '2027-01-04T06:00:00Z',
    endsAt: '2027-01-04T09:00:00Z',
    capacity: 2,
    seatsTaken: 0,
  },
].map((round) => ({
  ...round,
  startsAt: new Date(round.startsAt),
  endsAt: new Date(round.endsAt),
}))

const t = createTranslator({ locale: 'en', messages, namespace: 'workshop' })

function show(rounds = ROUNDS, initialChoice?: InitialChoice) {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <BookingProvider
        slug="kanom"
        initialChoice={initialChoice}
        rounds={toRoundOptions(rounds, 'en', NOW, t)}
        priceSatang={65_000}
      >
        <BookingPanel />
        <RoundTime />
        <RefundSteps />
        <BookingBar />
      </BookingProvider>
    </NextIntlClientProvider>,
  )
}

const press = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
/** Both the panel and the bar have the button. CSS shows one of them. */
async function book() {
  await userEvent.click(screen.getAllByRole('button', { name: 'Get hands-on' })[0]!)
  return mocks.startBooking.mock.lastCall?.[0]
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.startBooking.mockResolvedValue({ status: 'held', bookingId: 'b1' })
})
afterEach(cleanup)

describe('choosing a round and people', () => {
  test('starts with the first round for one person', async () => {
    show()

    expect(screen.getByRole('button', { name: 'Sat 9 Jan, 10:00' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(await book()).toEqual({ roundId: 'r1', people: 1 })
  })

  test('adds up the total and stops at the size of the group', async () => {
    show()

    await press('Add a person')
    await press('Add a person')

    expect(screen.getAllByText('฿1,950').length).toBeGreaterThan(0)
    const add = screen.getByRole('button', { name: 'Add a person' })
    expect(add).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(add)
    // Still focusable, so keyboard users keep their place.
    expect(add).toHaveFocus()
    expect(await book()).toEqual({ roundId: 'r1', people: 3 })
  })

  test('cannot go below one person', async () => {
    show()

    await press('Remove a person')

    expect(await book()).toEqual({ roundId: 'r1', people: 1 })
  })

  test('lowers the number of people when the new round is smaller', async () => {
    show()
    await press('Add a person')
    await press('Add a person')

    await press('Mon 4 Jan, 13:00')

    expect(await book()).toEqual({ roundId: 'r2', people: 2 })
  })

  test('says half or full day for the chosen round', async () => {
    const [first, second] = ROUNDS
    const longRound = { ...second!, endsAt: new Date('2027-01-04T13:00:00Z') }
    show([first!, longRound])
    expect(screen.getByText('Half a day')).toBeVisible()

    await press('Mon 4 Jan, 13:00')

    expect(screen.getByText('Full day')).toBeVisible()
  })

  test('says so when no round is coming', () => {
    show([])

    expect(screen.getByText(messages.workshop.noRounds)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Get hands-on' })).toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
  })
})

describe('refund steps', () => {
  const currentStep = () =>
    within(screen.getByRole('list'))
      .getAllByRole('listitem')
      .find((item) => item.getAttribute('aria-current') === 'step')

  test('follow the chosen round', async () => {
    show()
    expect(screen.getByText('Until 2 Jan')).toBeVisible()
    expect(screen.getByText('3 to 6 Jan')).toBeVisible()
    expect(screen.getByText('From 7 Jan')).toBeVisible()
    expect(currentStep()).toHaveTextContent('Full refund')

    await press('Mon 4 Jan, 13:00')

    expect(currentStep()).toHaveTextContent('Half back')
  })
})

describe('free seats', () => {
  const withSeatsTaken = (...taken: number[]) =>
    ROUNDS.map((round, index) => ({ ...round, seatsTaken: taken[index]! }))

  test('skips a full round and shows how many seats are taken', () => {
    show(withSeatsTaken(3, 1))

    expect(screen.getByRole('button', { name: 'Sat 9 Jan, 10:00 full' })).toBeDisabled()
    expect(screen.getByRole('meter', { name: '1 of 2 seats taken' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Add a person' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  test('asks for a new day when the chosen one filled up, instead of picking another', async () => {
    show(withSeatsTaken(3, 0), { round: 'r1', people: 1 })

    expect(screen.getAllByRole('alert')[0]).toHaveTextContent(messages.workshop.pickAgain)
    expect(screen.getAllByRole('button', { name: 'Get hands-on' })[0]).toBeDisabled()

    await press('Mon 4 Jan, 13:00')

    expect(screen.queryByRole('alert')).toBeNull()
    expect(await book()).toEqual({ roundId: 'r2', people: 1 })
  })

  test('says so when every round is full', () => {
    show(withSeatsTaken(3, 2))

    expect(screen.getByText(messages.workshop.allFull)).toBeVisible()
  })
})

describe('booking', () => {
  test('opens the booking once the seats are held', async () => {
    show()

    await book()

    expect(mocks.router.push).toHaveBeenCalledWith('/checkout/b1')
  })

  test('remembers the choice while logging in', async () => {
    mocks.startBooking.mockResolvedValue({ status: 'signedOut' })
    show()

    await book()

    const next = encodeURIComponent('/workshops/kanom?round=r1&people=1')
    expect(mocks.router.push).toHaveBeenCalledWith(`/login?next=${next}`)
  })

  test('starts from a choice made before logging in', async () => {
    show(ROUNDS, { round: 'r2', people: 2 })

    expect(await book()).toEqual({ roundId: 'r2', people: 2 })
  })

  test.each([
    [{ status: 'full', seatsLeft: 1 }, '1 seat left. Try fewer people or another day.'],
    [{ status: 'full', seatsLeft: 0 }, messages.workshop.justFull],
    [{ status: 'tooMany' }, messages.workshop.tooManyHolds],
    [{ status: 'closed' }, messages.workshop.roundClosed],
    [{ status: 'failed' }, messages.workshop.bookFailed],
  ])('explains %j and stays on the page', async (result, text) => {
    mocks.startBooking.mockResolvedValue(result)
    show()

    await book()

    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent(text)
    expect(mocks.router.push).not.toHaveBeenCalled()
  })

  test('explains a lost connection', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.startBooking.mockRejectedValue(new TypeError('Failed to fetch'))
    show()

    await book()

    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent(messages.workshop.bookFailed)
  })
})
