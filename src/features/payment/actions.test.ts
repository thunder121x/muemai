import { beforeEach, expect, test, vi } from 'vitest'
import { payForBooking } from './actions'

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), startPayment: vi.fn() }))

vi.mock('next-intl/server', () => ({ getLocale: async () => 'th' }))
vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))
vi.mock('./start-payment', () => ({ startPayment: mocks.startPayment }))

const ID = '628595fc-fd6d-426a-b763-49363dcb4f50'

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getSession.mockResolvedValue({ user: { id: 'user-1' } })
})

test('starts a payment for the logged-in person', async () => {
  mocks.startPayment.mockResolvedValue({ status: 'pay', url: 'https://stripe.test' })

  expect(await payForBooking(ID)).toEqual({ status: 'pay', url: 'https://stripe.test' })
  expect(mocks.startPayment).toHaveBeenCalledWith({
    bookingId: ID,
    userId: 'user-1',
    locale: 'th',
  })
})

test('refuses anything that is not a booking, and visitors', async () => {
  expect(await payForBooking({ id: ID })).toEqual({ status: 'failed' })
  mocks.getSession.mockResolvedValue(null)
  expect(await payForBooking(ID)).toEqual({ status: 'signedOut' })
  expect(mocks.startPayment).not.toHaveBeenCalled()
})

test('hides the cause of a failure but logs it', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.startPayment.mockRejectedValue(new Error('Stripe is down'))

  expect(await payForBooking(ID)).toEqual({ status: 'failed' })
  expect(JSON.stringify(log.mock.calls)).toContain('Stripe is down')
})
