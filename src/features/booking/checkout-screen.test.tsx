// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { CheckoutScreen } from './checkout-screen'
import type { BookingDetail } from './queries'

const mocks = vi.hoisted(() => ({ submitGuests: vi.fn(), payWithWallet: vi.fn() }))
vi.mock('./actions', () => ({ submitGuests: mocks.submitGuests }))
vi.mock('@/features/payment/actions', () => ({ payForBooking: vi.fn() }))
vi.mock('@/features/wallet/actions', () => ({
  payWithWallet: mocks.payWithWallet,
  topUpWallet: vi.fn(),
}))
vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const NOW = new Date('2027-01-01T03:00:00Z')
const booking = {
  id: 'b1',
  startsAt: new Date('2027-01-20T03:00:00Z'),
  heldUntil: new Date('2027-01-01T03:15:00Z'),
  people: 2,
  priceSatang: 55_000,
  guests: [],
  noteToTeacher: null,
  booker: { name: 'Fah', lastName: 'Jaidee', email: 'fah@example.com', phone: '0812345678' },
  workshop: { slug: 'pot', title: 'Pot', imagePath: '/x.jpg' },
} as unknown as BookingDetail

const getUi = (guests: { name: string; phone: string }[]) => (
  <NextIntlClientProvider locale="en" messages={messages}>
    <CheckoutScreen
      booking={{ ...booking, guests } as BookingDetail}
      now={NOW}
      balanceSatang={150_000}
      isWalletFirst={false}
    />
  </NextIntlClientProvider>
)

test('saving the names refreshes the page, but paying goes on in the same form', async () => {
  const { rerender } = render(getUi([]))
  mocks.submitGuests.mockImplementation(async () => {
    rerender(getUi([{ name: 'Nok', phone: '' }]))
    return 'saved'
  })
  mocks.payWithWallet.mockResolvedValue('changed')

  await userEvent.type(screen.getByLabelText('Name'), 'Nok')
  await userEvent.click(screen.getAllByRole('button', { name: 'Pay ฿1,100' })[0]!)

  expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent(messages.errors.walletFailed)
  expect(screen.getByLabelText('Name')).toHaveValue('Nok')
})
