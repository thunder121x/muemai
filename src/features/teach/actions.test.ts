import { beforeEach, expect, test, vi } from 'vitest'
import { sendReview } from '@/features/reviews/actions'
import { finishClassAction, setAttendance } from './actions'

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  checkIn: vi.fn(),
  finishClass: vi.fn(),
  writeReview: vi.fn(),
}))

vi.mock('@/db/client', () => ({ db: {} }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))
vi.mock('./check-in', async (load) => ({
  ...(await load<typeof import('./check-in')>()),
  checkIn: mocks.checkIn,
}))
vi.mock('./finish-class', async (load) => ({
  ...(await load<typeof import('./finish-class')>()),
  finishClass: mocks.finishClass,
}))
vi.mock('@/features/reviews/write-review', async (load) => ({
  ...(await load<typeof import('@/features/reviews/write-review')>()),
  writeReview: mocks.writeReview,
}))

const bookingId = '628595fc-fd6d-426a-b763-49363dcb4f50'
const CHECK_IN = { bookingId, position: 2, isPresent: true }
const REVIEW = { bookingId, rating: 5, tags: ['solo'], body: ' Lovely ' }

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getSession.mockResolvedValue({ user: { id: 'user-1' } })
})

test('checks in as the logged-in teacher, whatever else is sent', async () => {
  mocks.checkIn.mockResolvedValueOnce(true).mockResolvedValueOnce(false)

  expect(await setAttendance({ ...CHECK_IN, teacherId: 'user-2', now: 0 })).toBe('saved')
  expect(mocks.checkIn).toHaveBeenCalledWith({ ...CHECK_IN, teacherId: 'user-1' })
  expect(await setAttendance(CHECK_IN)).toBe('gone')
})

test('reviews as the logged-in person, with clean text and each tag once', async () => {
  mocks.writeReview.mockResolvedValue('saved')

  expect(await sendReview({ ...REVIEW, tags: ['solo', 'solo'], userId: 'user-2' })).toBe('saved')
  expect(mocks.writeReview).toHaveBeenCalledWith({
    ...REVIEW,
    body: 'Lovely',
    photos: [],
    userId: 'user-1',
  })
})

test('refuses bad input and visitors', async () => {
  for (const position of [0, 1.5, 101]) {
    expect(await setAttendance({ ...CHECK_IN, position })).toBe('failed')
  }
  for (const change of [
    { rating: 6 },
    { rating: 0 },
    { tags: ['rude'] },
    { body: 'a'.repeat(1001) },
  ]) {
    expect(await sendReview({ ...REVIEW, ...change })).toBe('failed')
  }
  mocks.getSession.mockResolvedValue(null)
  expect(await setAttendance(CHECK_IN)).toBe('signedOut')
  expect(await sendReview(REVIEW)).toBe('signedOut')
  expect(mocks.checkIn).not.toHaveBeenCalled()
  expect(mocks.writeReview).not.toHaveBeenCalled()
})

test('hides the cause of a failure but logs it', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.checkIn.mockRejectedValue(new Error('connection refused'))
  mocks.writeReview.mockRejectedValue(new Error('connection refused'))

  expect(await setAttendance(CHECK_IN)).toBe('failed')
  expect(await sendReview(REVIEW)).toBe('failed')
  expect(log).toHaveBeenCalledTimes(2)
})

test('finishes a class as the logged-in teacher, and says when it failed', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.finishClass.mockResolvedValueOnce('finished').mockRejectedValueOnce(new Error('down'))
  const roundId = bookingId

  expect(await finishClassAction({ roundId, teacherId: 'user-2', now: 0 })).toBe('finished')
  expect(mocks.finishClass).toHaveBeenCalledWith({ roundId, teacherId: 'user-1' })
  expect(await finishClassAction({ roundId })).toBe('failed')
  expect(await finishClassAction({ roundId: 'x' })).toBe('failed')
  mocks.getSession.mockResolvedValue(null)
  expect(await finishClassAction({ roundId })).toBe('signedOut')
})
