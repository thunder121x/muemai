import { beforeEach, describe, expect, test, vi } from 'vitest'
import { startBooking, submitGuests } from './actions'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/server', () => ({ after: (task: () => void) => task() }))

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  holdSeats: vi.fn(),
  saveGuests: vi.fn(),
  cancelPayment: vi.fn(),
  settleOwnPayment: vi.fn(),
}))

vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))
vi.mock('./hold', () => ({ holdSeats: mocks.holdSeats }))
vi.mock('@/features/payment/cancel-payment', () => ({ cancelPayment: mocks.cancelPayment }))
vi.mock('@/features/payment/unfinished', () => ({ settleOwnPayment: mocks.settleOwnPayment }))
vi.mock('./guests', () => ({ saveGuests: mocks.saveGuests }))

const ID = '628595fc-fd6d-426a-b763-49363dcb4f50'
const GUESTS = { guests: [{ name: ' Nok ', phone: '089 999 9999' }], note: '' }

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getSession.mockResolvedValue({ user: { id: 'user-1' } })
})

describe('startBooking', () => {
  test('holds seats for the logged-in person, whatever else is sent', async () => {
    mocks.holdSeats.mockResolvedValue({ status: 'held', bookingId: 'b1' })

    const result = await startBooking({ roundId: ID, people: 2, userId: 'user-2', priceSatang: 1 })

    expect(result).toEqual({ status: 'held', bookingId: 'b1' })
    expect(mocks.holdSeats).toHaveBeenCalledWith({ roundId: ID, people: 2, userId: 'user-1' })
  })

  test.each([
    [undefined],
    [{ roundId: 'nope', people: 1 }],
    [{ roundId: ID, people: 0 }],
    [{ roundId: ID, people: 1.5 }],
    [{ roundId: ID, people: '2' }],
    [{ roundId: ID, people: 1000 }],
  ])('refuses %j', async (input) => {
    expect(await startBooking(input)).toEqual({ status: 'failed' })
    expect(mocks.holdSeats).not.toHaveBeenCalled()
  })

  test('opens the booking that was just paid instead of holding more seats', async () => {
    mocks.settleOwnPayment.mockResolvedValue('b1')

    expect(await startBooking({ roundId: ID, people: 2 })).toEqual({
      status: 'held',
      bookingId: 'b1',
    })
    expect(mocks.holdSeats).not.toHaveBeenCalled()
  })

  test('closes the payment page of the booking it replaces, without telling the browser', async () => {
    const held = { status: 'held', bookingId: 'b2' }
    mocks.holdSeats.mockResolvedValue({ ...held, replacedSessionId: 'cs_old' })

    expect(await startBooking({ roundId: ID, people: 2 })).toEqual(held)
    expect(mocks.cancelPayment).toHaveBeenCalledWith('cs_old')
  })

  test('asks a visitor to log in', async () => {
    mocks.getSession.mockResolvedValue(null)

    expect(await startBooking({ roundId: ID, people: 1 })).toEqual({ status: 'signedOut' })
    expect(mocks.holdSeats).not.toHaveBeenCalled()
  })

  test('hides the cause of a failure from the visitor but logs it', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.holdSeats.mockRejectedValue(new Error('connection refused'))

    expect(await startBooking({ roundId: ID, people: 1 })).toEqual({ status: 'failed' })
    expect(JSON.stringify(log.mock.calls)).toContain('connection refused')
  })
})

describe('submitGuests', () => {
  test('saves clean values for the logged-in person', async () => {
    mocks.saveGuests.mockResolvedValue('saved')

    expect(await submitGuests(ID, GUESTS)).toBe('saved')
    expect(mocks.saveGuests).toHaveBeenCalledWith({
      bookingId: ID,
      userId: 'user-1',
      guests: [{ name: 'Nok', phone: '0899999999' }],
      note: '',
    })
  })

  test.each([
    ['nope', GUESTS],
    [ID, { guests: [{ name: '' }], note: '' }],
    [ID, { guests: [{ name: 'Nok', phone: '12' }], note: '' }],
    [ID, { guests: [], note: 'x'.repeat(501) }],
  ])('refuses %j with %j', async (id, input) => {
    expect(await submitGuests(id, input)).toBe('invalid')
    expect(mocks.saveGuests).not.toHaveBeenCalled()
  })

  test('asks a visitor to log in', async () => {
    mocks.getSession.mockResolvedValue(null)

    expect(await submitGuests(ID, GUESTS)).toBe('signedOut')
  })

  test('reports a failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.saveGuests.mockRejectedValue(new Error('connection refused'))

    expect(await submitGuests(ID, GUESTS)).toBe('failed')
  })
})
