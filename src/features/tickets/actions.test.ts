import { beforeEach, expect, test, vi } from 'vitest'
import { cancelTicket, moveTicket } from './actions'

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  cancelBooking: vi.fn(),
  moveBooking: vi.fn(),
}))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))
vi.mock('./cancel-booking', () => ({ cancelBooking: mocks.cancelBooking }))
vi.mock('./move-booking', async (load) => ({
  ...(await load<typeof import('./move-booking')>()),
  moveBooking: mocks.moveBooking,
}))

const REQUEST = { bookingId: '628595fc-fd6d-426a-b763-49363dcb4f50', expectedRefund: 65_000 }

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getSession.mockResolvedValue({ user: { id: 'user-1' } })
})

test('cancels for the logged-in person, whatever else is sent', async () => {
  mocks.cancelBooking.mockResolvedValue('cancelled')

  expect(await cancelTicket({ ...REQUEST, userId: 'user-2', now: 0 })).toBe('cancelled')
  expect(mocks.cancelBooking).toHaveBeenCalledWith({ ...REQUEST, userId: 'user-1' })
})

test('refuses bad input and visitors', async () => {
  expect(await cancelTicket({ ...REQUEST, expectedRefund: -1 })).toBe('failed')
  expect(await cancelTicket({ ...REQUEST, bookingId: 'nope' })).toBe('failed')
  mocks.getSession.mockResolvedValue(null)
  expect(await cancelTicket(REQUEST)).toBe('signedOut')
  expect(mocks.cancelBooking).not.toHaveBeenCalled()
})

test('hides the cause of a failure but logs it', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.cancelBooking.mockRejectedValue(new Error('connection refused'))

  expect(await cancelTicket(REQUEST)).toBe('failed')
  expect(JSON.stringify(log.mock.calls)).toContain('connection refused')
})

test('moves for the logged-in person, and refuses bad input and visitors', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const request = { bookingId: REQUEST.bookingId, roundId: crypto.randomUUID() }
  mocks.moveBooking.mockResolvedValueOnce('moved').mockRejectedValueOnce(new Error('down'))

  expect(await moveTicket({ ...request, userId: 'user-2', now: 0 })).toBe('moved')
  expect(mocks.moveBooking).toHaveBeenCalledWith({ ...request, userId: 'user-1' })
  expect(await moveTicket(request)).toBe('failed')
  expect(await moveTicket({ ...request, roundId: 'nope' })).toBe('failed')
  mocks.getSession.mockResolvedValue(null)
  expect(await moveTicket(request)).toBe('signedOut')
  expect(mocks.moveBooking).toHaveBeenCalledTimes(2)
})
