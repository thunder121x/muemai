import { beforeEach, expect, test, vi } from 'vitest'
import { updateProfile } from './actions'

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), saveProfile: vi.fn(), refresh: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath: mocks.refresh }))
vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))
vi.mock('./profile', () => ({ saveProfile: mocks.saveProfile }))

const PROFILE = { firstName: ' Fah ', lastName: 'Jaidee', phone: '081 234 5678' }

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getSession.mockResolvedValue({ user: { id: 'fah' } })
})

test('saves only the fields it knows, cleaned up', async () => {
  expect(await updateProfile({ ...PROFILE, email: 'other@example.com', id: 'nok' })).toBe('saved')
  expect(mocks.saveProfile).toHaveBeenCalledWith('fah', {
    firstName: 'Fah',
    lastName: 'Jaidee',
    phone: '0812345678',
  })
})

test('refuses bad input and visitors who are not logged in', async () => {
  expect(await updateProfile({ ...PROFILE, phone: 'nonsense' })).toBe('failed')
  mocks.getSession.mockResolvedValue(null)
  expect(await updateProfile(PROFILE)).toBe('signedOut')
  expect(mocks.saveProfile).not.toHaveBeenCalled()
})

test('says so when the database can’t save', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.saveProfile.mockRejectedValue(new Error('down'))
  expect(await updateProfile(PROFILE)).toBe('failed')
})
