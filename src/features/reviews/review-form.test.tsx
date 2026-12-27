// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { ReviewForm } from './review-form'

const mocks = vi.hoisted(() => ({ sendReview: vi.fn(), push: vi.fn(), replace: vi.fn() }))

vi.mock('./actions', () => ({ sendReview: mocks.sendReview }))
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}))

const t = messages.review
const pickStars = (name: string) => userEvent.click(screen.getByRole('radio', { name }))
const send = () => userEvent.click(screen.getByRole('button', { name: t.submit }))

beforeEach(() => {
  vi.resetAllMocks()
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ReviewForm bookingId="b1" houseSlug="baan" />
    </NextIntlClientProvider>,
  )
})
afterEach(cleanup)

test('sends stars, chosen tags and words, then shows the reviews', async () => {
  mocks.sendReview.mockResolvedValue('saved')

  await pickStars('4 stars')
  await userEvent.click(screen.getByRole('button', { name: t.patient }))
  await userEvent.click(screen.getByRole('button', { name: t.solo }))
  await userEvent.click(screen.getByRole('button', { name: t.patient }))
  await userEvent.type(screen.getByLabelText(t.body), 'Lovely')
  await send()

  expect(mocks.sendReview).toHaveBeenCalledWith({
    bookingId: 'b1',
    rating: 4,
    tags: ['solo'],
    body: 'Lovely',
  })
  expect(mocks.replace).toHaveBeenCalledWith('/houses/baan/reviews')
})

test('asks for stars before sending', async () => {
  await send()

  expect(screen.getByRole('alert')).toHaveTextContent(t.needRating)
  expect(mocks.sendReview).not.toHaveBeenCalled()

  await pickStars('1 star')
  expect(screen.queryByRole('alert')).toBeNull()
})

test('keeps the words when sending fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.sendReview.mockRejectedValue(new Error('offline'))

  await pickStars('5 stars')
  await userEvent.type(screen.getByLabelText(t.body), 'Lovely')
  await send()

  expect(await screen.findByRole('alert')).toHaveTextContent(t.failed)
  expect(screen.getByLabelText(t.body)).toHaveValue('Lovely')
})

test.each([
  ['closed', 'replace', '/tickets'],
  ['signedOut', 'push', '/login?next=%2Ftickets%2Fb1%2Freview'],
] as const)('when the answer is %s, moves on', async (result, method, path) => {
  mocks.sendReview.mockResolvedValue(result)

  await pickStars('5 stars')
  await send()

  expect(mocks[method]).toHaveBeenCalledWith(path)
})
