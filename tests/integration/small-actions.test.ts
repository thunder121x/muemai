import { beforeEach, expect, test, vi } from 'vitest'
import { uploadPhoto } from '@/features/photos/actions'
import { sendReply } from '@/features/reviews/actions'
import { sendNote } from '@/features/tickets/actions'

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  replyToReview: vi.fn(),
  saveNote: vi.fn(),
  getReviewable: vi.fn(),
  getOwnHouse: vi.fn(),
  addPhoto: vi.fn(),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))
vi.mock('@/features/teach/queries', () => ({ getOwnHouse: mocks.getOwnHouse }))
vi.mock('@/features/photos/add-photo', () => ({ addPhoto: mocks.addPhoto }))
vi.mock('@/features/reviews/reply', async (load) => ({
  ...(await load<typeof import('@/features/reviews/reply')>()),
  replyToReview: mocks.replyToReview,
}))
vi.mock('@/features/reviews/write-review', async (load) => ({
  ...(await load<typeof import('@/features/reviews/write-review')>()),
  getReviewable: mocks.getReviewable,
}))
vi.mock('@/features/tickets/save-note', async (load) => ({
  ...(await load<typeof import('@/features/tickets/save-note')>()),
  saveNote: mocks.saveNote,
}))

const id = crypto.randomUUID()

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.getSession.mockResolvedValue({ user: { id: 'me' } })
})

test('replies and notes come from the logged-in person, with clean text', async () => {
  mocks.replyToReview.mockResolvedValueOnce('saved').mockRejectedValueOnce(new Error('down'))
  mocks.saveNote.mockResolvedValueOnce('saved').mockRejectedValueOnce(new Error('down'))
  const reply = { reviewId: id, body: ' Thanks ' }
  const note = { bookingId: id, note: ' No milk ' }

  expect(await sendReply({ ...reply, userId: 'other' })).toBe('saved')
  expect(mocks.replyToReview).toHaveBeenCalledWith({ reviewId: id, body: 'Thanks', userId: 'me' })
  expect(await sendNote({ ...note, userId: 'other' })).toBe('saved')
  expect(mocks.saveNote).toHaveBeenCalledWith({ bookingId: id, note: 'No milk', userId: 'me' })
  expect(await sendReply(reply)).toBe('failed')
  expect(await sendNote(note)).toBe('failed')

  expect(await sendReply({ ...reply, body: '  ' })).toBe('failed')
  expect(await sendReply({ ...reply, body: 'a'.repeat(501) })).toBe('failed')
  expect(await sendNote({ ...note, note: 'a'.repeat(501) })).toBe('failed')
  mocks.getSession.mockResolvedValue(null)
  expect(await sendReply(reply)).toBe('signedOut')
  expect(await sendNote(note)).toBe('signedOut')
})

test('only teachers and people who can write a review add photos', async () => {
  mocks.addPhoto.mockResolvedValue({ status: 'added', path: '/photos/a.webp' })
  const form = (bookingId?: string) => {
    const data = new FormData()
    data.set('photo', new File(['x'], 'a.jpg'))
    if (bookingId) data.set('bookingId', bookingId)
    return data
  }
  expect(await uploadPhoto('x' as unknown as FormData)).toEqual({ status: 'unreadable' })
  for (const bookingId of [undefined, 'x', id]) {
    expect(await uploadPhoto(form(bookingId))).toEqual({ status: 'failed' })
  }
  expect(mocks.getReviewable).toHaveBeenCalledExactlyOnceWith({ bookingId: id, userId: 'me' }, 'th')

  mocks.getReviewable.mockResolvedValue({ bookingId: id })
  expect(await uploadPhoto(form(id))).toMatchObject({ status: 'added' })
  mocks.getOwnHouse.mockResolvedValue({ id: 'house' })
  expect(await uploadPhoto(form())).toMatchObject({ status: 'added' })
})
