// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Review } from '@/features/reviews/queries'
import messages from '../../../../messages/en.json'
import { WaitingReviews } from './waiting-reviews'

const mocks = vi.hoisted(() => ({ sendReply: vi.fn(), push: vi.fn() }))
vi.mock('@/features/reviews/actions', () => mocks)
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }))

const t = messages.teachHouse
const review = (id: string, name: string): Review => ({
  id,
  rating: 4,
  tags: [],
  body: `From ${name}`,
  reply: null,
  photos: [],
  name,
  people: 1,
  startsAt: new Date('2027-01-09T03:00:00Z'),
})
const view = (reviews: readonly Review[], total = reviews.length) => (
  <NextIntlClientProvider locale="en" messages={messages}>
    <WaitingReviews house="Baan" reviews={reviews} total={total} />
  </NextIntlClientProvider>
)
const send = () => userEvent.click(screen.getAllByRole('button', { name: t.send })[0]!)

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

test('answers one review, then moves on to the others', async () => {
  mocks.sendReply.mockResolvedValue('saved')
  const { rerender } = render(view([review('r1', 'Fah'), review('r2', 'Nok')], 25))
  expect(screen.getByText('23 more reviews are waiting for you')).toBeVisible()

  await userEvent.type(screen.getByLabelText('Reply to Fah'), 'Thanks')
  await send()
  expect(mocks.sendReply).toHaveBeenCalledWith({ reviewId: 'r1', body: 'Thanks' })
  // The page brings the shorter list. The keyboard is not lost with the form.
  rerender(view([review('r2', 'Nok')], 24))
  expect(screen.getByRole('status')).toHaveTextContent(t.replied)
  expect(screen.getByRole('heading', { name: t.waiting })).toHaveFocus()
})

test('needs words, and keeps them when sending fails', async () => {
  mocks.sendReply.mockResolvedValueOnce('failed').mockResolvedValueOnce('signedOut')
  render(view([review('r1', 'Fah')]))
  await send()
  const field = screen.getByLabelText('Reply to Fah')
  expect(field).toHaveFocus()
  expect(screen.getByText(t.needReply)).toBeVisible()
  expect(mocks.sendReply).not.toHaveBeenCalled()

  await userEvent.type(field, 'Thanks')
  await send()
  expect(screen.getByRole('alert')).toHaveTextContent(t.failed)
  expect(field).toHaveValue('Thanks')
  await send()
  expect(mocks.push).toHaveBeenCalledWith('/login?next=%2Fteach%2Fhouse')
})

test('leaves someone alone who is already writing the next reply', async () => {
  let answer: (result: string) => void
  mocks.sendReply.mockReturnValue(new Promise((resolve) => (answer = resolve)))
  render(view([review('r1', 'Fah'), review('r2', 'Nok')]))
  await userEvent.type(screen.getByLabelText('Reply to Fah'), 'Thanks')
  await send()
  const next = screen.getByLabelText('Reply to Nok')
  await userEvent.type(next, 'Hel')
  answer!('saved')
  expect(await screen.findByText(t.replied)).toBeVisible()
  expect(next).toHaveFocus()
})

test('says when everything is answered', () => {
  render(view([]))
  expect(within(document.body).getByText(t.allAnswered)).toBeVisible()
})
