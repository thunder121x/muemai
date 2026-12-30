// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps, ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { getAmountsFor } from './amounts'
import type { WalletEntry } from './queries'
import { TopUpScreen } from './top-up-screen'
import { WalletScreen } from './wallet-screen'

const mocks = vi.hoisted(() => ({ topUpWallet: vi.fn(), push: vi.fn() }))
vi.mock('./actions', () => mocks)
vi.mock('./queries', () => ({ MAX_ENTRIES: 30 }))
vi.mock('@/features/account/account-frame', () => ({
  AccountFrame: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const t = messages.wallet
const show = (ui: ReactNode) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )
const entry = (change: Partial<WalletEntry>): WalletEntry => ({
  id: 'e1',
  kind: 'topUp',
  amountSatang: 150_000,
  createdAt: new Date('2027-01-09T03:00:00Z'),
  craft: null,
  title: null,
  ...change,
})

beforeEach(() => vi.resetAllMocks())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('shows the balance and where money came from and went', () => {
  show(
    <WalletScreen
      balanceSatang={85_000}
      entries={[
        entry({ id: '1', kind: 'refund', amountSatang: 65_000, craft: 'cooking', title: 'Kanom' }),
        entry({ id: '2', kind: 'payment', amountSatang: -130_000, craft: 'cooking', title: 'Pot' }),
        entry({ id: '3' }),
      ]}
    />,
  )
  expect(screen.getByText('฿850')).toBeVisible()
  const rows = screen.getAllByRole('listitem').map(({ textContent }) => textContent)
  expect(rows).toEqual(['KanomRefund on 9 Jan+฿650', 'Pot9 Jan−฿1,300', 'Money added9 Jan+฿1,500'])
})

test('adds the chosen amount on Stripe’s page', async () => {
  const assign = vi.fn()
  vi.stubGlobal('location', { href: 'http://localhost/', assign })
  mocks.topUpWallet.mockResolvedValue({ status: 'pay', url: 'https://stripe.test/pay' })
  show(<WalletScreen balanceSatang={0} entries={[]} />)
  expect(screen.getByText(t.noHistory)).toBeVisible()

  await userEvent.click(screen.getByRole('button', { name: '฿300' }))
  await userEvent.click(screen.getByRole('button', { name: 'Add ฿300' }))
  expect(mocks.topUpWallet).toHaveBeenCalledWith({ amountSatang: 30_000 })
  expect(assign).toHaveBeenCalledWith('https://stripe.test/pay')
})

test('gives the test card before Stripe’s page opens', () => {
  show(<WalletScreen balanceSatang={0} entries={[]} />)
  expect(screen.getByText('4242 4242 4242 4242')).toBeVisible()
})

test.each([
  ['failed', messages.errors.topUpFailed],
  ['tooMany', messages.errors.topUpTooMany],
  ['unavailable', messages.errors.payUnavailable],
])('explains when adding is %s', async (status, text) => {
  mocks.topUpWallet.mockResolvedValue({ status })
  show(<WalletScreen balanceSatang={0} entries={[]} />)
  await userEvent.click(screen.getByRole('button', { name: 'Add ฿750' }))
  expect(screen.getByRole('alert')).toHaveTextContent(text)
})

test('asks to log in again', async () => {
  mocks.topUpWallet.mockResolvedValue({ status: 'signedOut' })
  show(<WalletScreen balanceSatang={0} entries={[]} />)
  await userEvent.click(screen.getByRole('button', { name: 'Add ฿750' }))
  expect(mocks.push).toHaveBeenCalledWith('/login?next=%2Faccount%2Fwallet')
})

test.each([
  ['added', 'b1', t.addedTitle, t.continue, '/checkout/b1?pay=wallet'],
  ['added', undefined, t.addedTitle, t.see, '/account/wallet'],
  ['open', undefined, t.openTitle, t.lookAgain, '/account/wallet/top-up/t1'],
  ['closed', 'b1', t.closedTitle, t.tryAgain, '/checkout/b1?pay=wallet'],
  ['closed', undefined, t.closedTitle, t.tryAgain, '/account/wallet'],
] as const)('after Stripe: %s, booking %s', (state, bookingId, title, link, href) => {
  show(<TopUpScreen topUpId="t1" state={state} bookingId={bookingId} balanceSatang={85_000} />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title)
  expect(screen.getByText(/You now have ฿850/)).toBeVisible()
  expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', href)
})

test('only offers amounts that cover what is missing', () => {
  expect(getAmountsFor(40_000)).toEqual([75_000, 150_000, 300_000])
  expect(getAmountsFor(300_000)).toEqual([300_000])
  expect(getAmountsFor(300_001)).toEqual([])
})
