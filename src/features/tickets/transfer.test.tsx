// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { AcceptButton } from './accept-button'
import { TransferLink } from './transfer-link'

const mocks = vi.hoisted(() => ({
  createTransferLink: vi.fn(),
  revokeTransferLink: vi.fn(),
  acceptTicket: vi.fn(),
  router: { replace: vi.fn(), refresh: vi.fn() },
}))

vi.mock('./transfer-actions', () => mocks)
vi.mock('@/i18n/navigation', () => ({ useRouter: () => mocks.router }))

const LINK = 'http://localhost/en/tickets/accept/secret'
const { send, accept } = messages

const show = (ui: ReactNode) => {
  const person = userEvent.setup()
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )
  return (name: string) => person.click(screen.getByRole('button', { name }))
}

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

describe('TransferLink', () => {
  test('makes a link, copies it, then stops it', async () => {
    mocks.createTransferLink.mockResolvedValue({ status: 'created', url: LINK })
    mocks.revokeTransferLink.mockResolvedValue({ status: 'withdrawn' })
    const press = show(<TransferLink bookingId="b1" title="Kanom" hasLink={false} />)
    expect(screen.queryByRole('button', { name: send.withdraw })).toBeNull()

    await press(send.create)
    expect(await screen.findByLabelText(send.link)).toHaveValue(LINK)
    expect(screen.getByRole('status')).toHaveFocus()

    await press(send.copy)
    expect(await navigator.clipboard.readText()).toBe(LINK)
    expect(screen.getByRole('status')).toHaveTextContent(send.copied)

    await press(send.withdraw)
    expect(mocks.revokeTransferLink).toHaveBeenCalledWith('b1')
    expect(await screen.findByText(send.withdrawn)).toBeVisible()
    expect(screen.queryByLabelText(send.link)).toBeNull()
  })

  test('warns that a new link stops the one already sent', () => {
    show(<TransferLink bookingId="b1" title="Kanom" hasLink />)

    expect(screen.getByText(send.alreadyOpen)).toBeVisible()
    expect(screen.getByRole('button', { name: send.createNew })).toBeVisible()
  })

  test('never says the ticket is still theirs after a friend took it', async () => {
    mocks.revokeTransferLink.mockResolvedValue({ status: 'gone' })
    await show(<TransferLink bookingId="b1" title="Kanom" hasLink />)(send.withdraw)

    expect(await screen.findByText(send.gone)).toBeVisible()
    expect(screen.queryByRole('button')).toBeNull()
  })

  test('explains a failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.createTransferLink.mockRejectedValue(new TypeError('Failed to fetch'))
    await show(<TransferLink bookingId="b1" title="Kanom" hasLink={false} />)(send.create)

    expect(await screen.findByRole('alert')).toHaveTextContent(send.failed)
  })
})

describe('AcceptButton', () => {
  test('opens the ticket after accepting', async () => {
    mocks.acceptTicket.mockResolvedValue({ status: 'accepted', bookingId: 'b1' })
    await show(<AcceptButton token="secret" />)(accept.submit)

    expect(mocks.router.replace).toHaveBeenCalledWith('/checkout/b1')
  })

  test('shows the page again when the link was just used', async () => {
    mocks.acceptTicket.mockResolvedValue({ status: 'invalid' })
    await show(<AcceptButton token="secret" />)(accept.submit)

    expect(mocks.router.refresh).toHaveBeenCalled()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('explains a failure', async () => {
    mocks.acceptTicket.mockResolvedValue({ status: 'failed' })
    await show(<AcceptButton token="secret" />)(accept.submit)

    expect(await screen.findByRole('alert')).toHaveTextContent(accept.failed)
  })
})
