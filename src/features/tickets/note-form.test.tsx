// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { NoteForm } from './note-form'

const mocks = vi.hoisted(() => ({ sendNote: vi.fn(), push: vi.fn() }))
vi.mock('./actions', () => mocks)
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }))

const t = messages.ticket
const save = () => userEvent.click(screen.getByRole('button', { name: t.noteSave }))

beforeEach(() => {
  vi.resetAllMocks()
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <NoteForm bookingId="b1" note="No nuts" />
    </NextIntlClientProvider>,
  )
})
afterEach(cleanup)

test('changes the note, and says so until it is changed again', async () => {
  mocks.sendNote.mockResolvedValue('saved')
  const field = screen.getByLabelText(t.note)
  expect(field).toHaveValue('No nuts')

  await userEvent.type(field, ' or milk')
  await save()
  expect(mocks.sendNote).toHaveBeenCalledWith({ bookingId: 'b1', note: 'No nuts or milk' })
  expect(screen.getByRole('status')).toHaveTextContent(t.noteSaved)
  await userEvent.type(field, '!')
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})

test('explains why it could not be saved', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.sendNote
    .mockResolvedValueOnce('closed')
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce('signedOut')
  await save()
  expect(screen.getByRole('alert')).toHaveTextContent(t.note_closed)
  await save()
  expect(screen.getByRole('alert')).toHaveTextContent(t.note_failed)
  await save()
  expect(mocks.push).toHaveBeenCalledWith('/login?next=%2Ftickets%2Fb1')
})
