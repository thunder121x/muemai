// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { CancelButton } from './cancel-button'

const mocks = vi.hoisted(() => ({
  cancelTicket: vi.fn(),
  router: { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() },
}))

vi.mock('./actions', () => ({ cancelTicket: mocks.cancelTicket }))
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => mocks.router,
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const text = messages.cancel

async function press(refundSatang = 65_000, name = text.submit, canChooseWallet = false) {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <CancelButton
        bookingId="b1"
        refundSatang={refundSatang}
        isPaidByOther={false}
        canChooseWallet={canChooseWallet}
      />
    </NextIntlClientProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name }))
}

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

test('sends the refund that was shown, then shows the page again', async () => {
  mocks.cancelTicket.mockResolvedValue('cancelled')
  await press()

  expect(mocks.cancelTicket).toHaveBeenCalledWith({
    bookingId: 'b1',
    expectedRefund: 65_000,
    toWallet: false,
  })
  expect(mocks.router.refresh).toHaveBeenCalled()
  expect(screen.queryByRole('alert')).toBeNull()
})

test('says so on the button when nothing is given back', async () => {
  mocks.cancelTicket.mockResolvedValue('cancelled')
  await press(0, text.submitNoRefund)

  expect(mocks.cancelTicket).toHaveBeenCalledWith({
    bookingId: 'b1',
    expectedRefund: 0,
    toWallet: false,
  })
})

test('someone who paid by card can choose the wallet', async () => {
  mocks.cancelTicket.mockResolvedValueOnce('failed').mockResolvedValueOnce('cancelled')
  await press(65_000, text.submit, true)
  expect(mocks.cancelTicket).toHaveBeenLastCalledWith(expect.objectContaining({ toWallet: false }))

  await userEvent.click(screen.getByRole('button', { name: /^Wallet/ }))
  await userEvent.click(screen.getByRole('button', { name: text.submit }))
  expect(mocks.cancelTicket).toHaveBeenLastCalledWith(expect.objectContaining({ toWallet: true }))
})

test('asks to check the new amount when the refund has changed', async () => {
  mocks.cancelTicket.mockResolvedValue('changed')
  await press()

  expect(await screen.findByRole('alert')).toHaveTextContent(text.changed)
  expect(mocks.router.refresh).toHaveBeenCalled()
})

test('goes to the list when the ticket can no longer be cancelled', async () => {
  mocks.cancelTicket.mockResolvedValue('closed')
  await press()

  expect(mocks.router.replace).toHaveBeenCalledWith('/tickets')
})

test('explains a lost connection', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.cancelTicket.mockRejectedValue(new TypeError('Failed to fetch'))
  await press()

  expect(await screen.findByRole('alert')).toHaveTextContent(text.failed)
})

test('asks to log in again when the session has ended', async () => {
  mocks.cancelTicket.mockResolvedValue('signedOut')
  await press()

  expect(mocks.router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/login\?next=/))
})
