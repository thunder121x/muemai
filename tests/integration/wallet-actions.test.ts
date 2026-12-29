import { beforeEach, expect, test, vi } from 'vitest'
import { payWithWallet, topUpWallet } from '@/features/wallet/actions'

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  payFromWallet: vi.fn(),
  startTopUp: vi.fn(),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next-intl/server', () => ({
  getLocale: async () => 'en',
  getTranslations: async () => (key: string) => key,
}))
vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))
vi.mock('@/features/wallet/pay-from-wallet', () => ({ payFromWallet: mocks.payFromWallet }))
vi.mock('@/features/wallet/start-top-up', async (load) => ({
  ...(await load<typeof import('@/features/wallet/start-top-up')>()),
  startTopUp: mocks.startTopUp,
}))

const id = crypto.randomUUID()

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.getSession.mockResolvedValue({ user: { id: 'me', email: 'me@example.com' } })
})

test('pays as the logged-in person', async () => {
  mocks.payFromWallet.mockResolvedValueOnce('paid').mockRejectedValueOnce(new Error('down'))
  expect(await payWithWallet(id)).toBe('paid')
  expect(mocks.payFromWallet).toHaveBeenCalledWith({ bookingId: id, userId: 'me' })
  expect(await payWithWallet(id)).toBe('failed')
  expect(await payWithWallet({ bookingId: id })).toBe('failed')
  mocks.getSession.mockResolvedValue(null)
  expect(await payWithWallet(id)).toBe('signedOut')
})

test('adds only the amounts on offer, to the own wallet', async () => {
  mocks.startTopUp
    .mockResolvedValueOnce({ status: 'pay', url: 'x' })
    .mockRejectedValueOnce(new Error('down'))
  const request = { amountSatang: 75_000, bookingId: id }
  expect(await topUpWallet({ ...request, userId: 'other', itemName: 'x' })).toMatchObject({
    status: 'pay',
  })
  expect(mocks.startTopUp).toHaveBeenCalledWith({
    ...request,
    userId: 'me',
    email: 'me@example.com',
    locale: 'en',
    itemName: 'itemName',
  })
  expect(await topUpWallet(request)).toEqual({ status: 'failed' })
  for (const amountSatang of [1, -75_000, 0, 75_000.5, '75000', 10_000_000]) {
    expect(await topUpWallet({ amountSatang })).toEqual({ status: 'failed' })
  }
  mocks.getSession.mockResolvedValue(null)
  expect(await topUpWallet(request)).toEqual({ status: 'signedOut' })
  expect(mocks.startTopUp).toHaveBeenCalledTimes(2)
})
