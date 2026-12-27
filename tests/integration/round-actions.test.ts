import { beforeEach, expect, test, vi } from 'vitest'
import {
  cancelRoundAction,
  changeSeatsAction,
  openRoundAction,
} from '@/features/teach/rounds/actions'

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  openRound: vi.fn(),
  changeSeats: vi.fn(),
  cancelRound: vi.fn(),
  closeCancelledRounds: vi.fn(),
  finishPayments: vi.fn(),
  revalidatePath: vi.fn(),
}))
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }))
vi.mock('next/server', () => ({ after: (task: () => void) => task() }))
vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))
vi.mock('@/features/teach/rounds/change-rounds', () => mocks)
vi.mock('@/features/payment/close-cancelled-rounds', () => mocks)

const id = crypto.randomUUID()

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.getSession.mockResolvedValue({ user: { id: 'teacher' } })
})

test('reads the date and time as Thai time', async () => {
  mocks.openRound.mockResolvedValue('opened')
  const input = { workshopId: id, date: '2027-01-09', time: '10:00', capacity: '8' }
  expect(await openRoundAction({ ...input, userId: 'other' })).toBe('opened')
  expect(mocks.openRound).toHaveBeenCalledWith({
    workshopId: id,
    startsAt: new Date('2027-01-09T03:00:00Z'),
    capacity: 8,
    userId: 'teacher',
  })
  expect(mocks.revalidatePath).toHaveBeenCalled()

  for (const change of [{ date: '2027-02-30' }, { time: '25:00' }, { capacity: '51' }]) {
    expect(await openRoundAction({ ...input, ...change })).toBe('invalid')
  }
})

test('needs a person who is logged in, and says when saving failed', async () => {
  mocks.changeSeats.mockRejectedValue(new Error('down'))
  expect(await changeSeatsAction({ roundId: id, capacity: 8 })).toBe('failed')
  mocks.getSession.mockResolvedValue(null)
  expect(await changeSeatsAction({ roundId: id, capacity: 8 })).toBe('signedOut')
})

test('sends refunds only after a date is really cancelled', async () => {
  mocks.cancelRound.mockResolvedValueOnce('needReason').mockResolvedValue('cancelled')
  expect(await cancelRoundAction({ roundId: id, reason: '' })).toBe('needReason')
  expect(mocks.closeCancelledRounds).not.toHaveBeenCalled()
  expect(mocks.revalidatePath).not.toHaveBeenCalled()

  mocks.closeCancelledRounds.mockResolvedValueOnce({ owed: ['s1'], unpaid: [] })
  expect(await cancelRoundAction({ roundId: id, reason: 'ill' })).toBe('cancelled')
  expect(mocks.finishPayments).toHaveBeenCalledWith({ owed: ['s1'], unpaid: [] })

  // The date is closed even when the rest has to wait.
  mocks.closeCancelledRounds.mockRejectedValueOnce(new Error('down'))
  expect(await cancelRoundAction({ roundId: id, reason: 'ill' })).toBe('cancelled')
})
