import { beforeEach, expect, test, vi } from 'vitest'
import TicketPage from './page'

const mocks = vi.hoisted(() => ({ findOwnBooking: vi.fn(), redirect: vi.fn() }))
vi.mock('next-intl/server', () => ({ getLocale: () => 'en', getTranslations: vi.fn() }))
vi.mock('@/env', () => ({ env: { BETTER_AUTH_URL: 'https://muemai.test' } }))
vi.mock('@/features/payment/find-booking', () => mocks)
vi.mock('@/features/tickets/ticket-screen', () => ({ TicketScreen: () => null }))
vi.mock('@/i18n/navigation', () => mocks)

const DAY = 86_400_000
const inDays = (days: number) => new Date(Date.now() + days * DAY)
const open = async (change = {}) => {
  mocks.findOwnBooking.mockResolvedValue({
    id: 'b1',
    roundId: 'r1',
    status: 'confirmed',
    isClassCancelled: false,
    endsAt: inDays(1),
    ...change,
  })
  const props = { params: Promise.resolve({ id: 'b1' }), searchParams: Promise.resolve({}) }
  return (await TicketPage(props as never)) as { props: { checkInUrl?: string } } | undefined
}

beforeEach(() => vi.resetAllMocks())

test('the code opens this booking on the teacher’s list, until check-in closes', async () => {
  expect((await open())?.props.checkInUrl).toBe('https://muemai.test/teach/r1?booking=b1')
  expect((await open({ endsAt: inDays(-6) }))?.props.checkInUrl).toBeDefined()
  expect((await open({ endsAt: inDays(-8) }))?.props.checkInUrl).toBeUndefined()
  expect(mocks.redirect).not.toHaveBeenCalled()
})

test.each([{ status: 'held' }, { status: 'cancelled' }, { isClassCancelled: true }])(
  '%o is not a ticket',
  async (change) => {
    await open(change)
    expect(mocks.redirect).toHaveBeenCalledWith({ href: '/checkout/b1', locale: 'en' })
  },
)
