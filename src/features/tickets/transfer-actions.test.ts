import { beforeEach, expect, test, vi } from 'vitest'
import { acceptTicket, createTransferLink, revokeTransferLink } from './transfer-actions'

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  createTransfer: vi.fn(),
  revokeTransfer: vi.fn(),
  acceptTransfer: vi.fn(),
}))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next-intl/server', () => ({ getLocale: async () => 'en' }))
vi.mock('@/env', () => ({ env: { BETTER_AUTH_URL: 'https://muemai.test' } }))
vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))
vi.mock('@/i18n/navigation', () => ({
  getPathname: ({ href, locale }: { href: string; locale: string }) => `/${locale}${href}`,
}))
vi.mock('./transfer', () => mocks)

const ID = '628595fc-fd6d-426a-b763-49363dcb4f50'
const TOKEN = 'a'.repeat(43)

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getSession.mockResolvedValue({ user: { id: 'user-1' } })
})

test('makes a full link for the owner', async () => {
  mocks.createTransfer.mockResolvedValue(TOKEN)

  expect(await createTransferLink(ID)).toEqual({
    status: 'created',
    url: `https://muemai.test/en/tickets/accept/${TOKEN}`,
  })
  expect(mocks.createTransfer).toHaveBeenCalledWith({ bookingId: ID, userId: 'user-1' })
})

test('accepts and withdraws for the logged-in person', async () => {
  mocks.acceptTransfer.mockResolvedValue({ status: 'accepted', bookingId: ID })

  expect(await acceptTicket(TOKEN)).toEqual({ status: 'accepted', bookingId: ID })
  expect(mocks.acceptTransfer).toHaveBeenCalledWith({ token: TOKEN, userId: 'user-1' })
  mocks.revokeTransfer.mockResolvedValue(true)
  expect(await revokeTransferLink(ID)).toEqual({ status: 'withdrawn' })
  expect(mocks.revokeTransfer).toHaveBeenCalledWith({ bookingId: ID, userId: 'user-1' })
})

test('says when the ticket is no longer theirs', async () => {
  mocks.createTransfer.mockResolvedValue(undefined)
  mocks.revokeTransfer.mockResolvedValue(false)

  expect(await createTransferLink(ID)).toEqual({ status: 'gone' })
  expect(await revokeTransferLink(ID)).toEqual({ status: 'gone' })
})

test('refuses bad input and visitors', async () => {
  expect(await createTransferLink('nope')).toEqual({ status: 'failed' })
  expect(await revokeTransferLink('nope')).toEqual({ status: 'failed' })
  expect(await acceptTicket('short')).toEqual({ status: 'invalid' })

  mocks.getSession.mockResolvedValue(null)
  expect(await createTransferLink(ID)).toEqual({ status: 'failed' })
  expect(await revokeTransferLink(ID)).toEqual({ status: 'failed' })
  expect(await acceptTicket(TOKEN)).toEqual({ status: 'failed' })
  expect(mocks.createTransfer).not.toHaveBeenCalled()
  expect(mocks.acceptTransfer).not.toHaveBeenCalled()
})

test('logs a failure without the secret link', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const error = new Error('connection refused')
  mocks.createTransfer.mockRejectedValue(error)
  mocks.revokeTransfer.mockRejectedValue(error)
  mocks.acceptTransfer.mockRejectedValue(error)

  expect(await createTransferLink(ID)).toEqual({ status: 'failed' })
  expect(await revokeTransferLink(ID)).toEqual({ status: 'failed' })
  expect(await acceptTicket(TOKEN)).toEqual({ status: 'failed' })
  expect(log).toHaveBeenCalledTimes(3)
  expect(JSON.stringify(log.mock.calls)).not.toContain(TOKEN)
})
