import { beforeEach, expect, test, vi } from 'vitest'
import { markHandSeen } from './actions'

const { getSession, setHandSeen } = vi.hoisted(() => ({
  getSession: vi.fn(),
  setHandSeen: vi.fn(),
}))
vi.mock('@/features/auth/session', () => ({ getSession }))
vi.mock('./queries', () => ({ setHandSeen }))

const STAINED_AT = new Date('2026-01-09T06:00:00Z')

beforeEach(() => vi.resetAllMocks())

test('remembers it for the person who is logged in', async () => {
  getSession.mockResolvedValue({ user: { id: 'fah' } })
  await markHandSeen(STAINED_AT)
  expect(setHandSeen).toHaveBeenCalledWith('fah', STAINED_AT)
})

test('does nothing when logged out', async () => {
  getSession.mockResolvedValue(null)
  await markHandSeen(STAINED_AT)
  expect(setHandSeen).not.toHaveBeenCalled()
})

test('a database problem is logged and does not reach the page', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  getSession.mockResolvedValue({ user: { id: 'fah' } })
  setHandSeen.mockRejectedValue(new Error('down'))

  await expect(markHandSeen(STAINED_AT)).resolves.toBeUndefined()
  expect(log).toHaveBeenCalled()
})

test('ignores anything but a date, and never looks into the future', async () => {
  getSession.mockResolvedValue({ user: { id: 'fah' } })
  await markHandSeen('tomorrow')
  expect(setHandSeen).not.toHaveBeenCalled()

  await markHandSeen(new Date(Date.now() + 86_400_000))
  expect(setHandSeen.mock.calls[0]?.[1].getTime()).toBeLessThanOrEqual(Date.now())
})
