// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import messages from '../../../../messages/en.json'
import { ClassEditor } from './class-editor'
import { EMPTY_CLASS, type ClassForm } from './class-form'

const mocks = vi.hoisted(() => ({
  submitClass: vi.fn(),
  uploadPhoto: vi.fn(),
  shrinkPhoto: vi.fn(),
  push: vi.fn(),
}))
vi.mock('./actions', () => ({ submitClass: mocks.submitClass }))
vi.mock('@/features/photos/actions', () => ({ uploadPhoto: mocks.uploadPhoto }))
vi.mock('@/features/photos/shrink-photo', () => ({ shrinkPhoto: mocks.shrinkPhoto }))
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }))

const t = messages.classes
const PHOTO = '/photos/0b8f7a52-6f0e-4a38-9a51-0d1f3c6f2a11.webp'
const READY: ClassForm = {
  ...EMPTY_CLASS,
  title: 'ขนมครก',
  description: 'ก่อเตา',
  included: 'เตา',
  photo: PHOTO,
  photoAlt: 'เตา',
  craft: 'cooking',
  priceBaht: '650',
  groupSize: '8',
  hours: '3',
}

const show = (form = READY, props = {}) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ClassEditor form={form} place="Baan" canUpload {...props} />
    </NextIntlClientProvider>,
  )
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  vi.resetAllMocks()
  mocks.submitClass.mockResolvedValue('saved')
})
afterEach(cleanup)

test('sends a finished class, then goes to the list', async () => {
  show(READY, { id: 'class-1' })
  await press(t.submit)

  expect(mocks.submitClass).toHaveBeenCalledWith({ id: 'class-1', form: READY, isSubmitted: true })
  expect(mocks.push).toHaveBeenCalledWith('/teach/classes')
})

test('an empty class can be kept as a draft, but not sent', async () => {
  show(EMPTY_CLASS)
  await press(t.submit)
  expect(await screen.findByText(messages.errors.photoNeeded)).toBeTruthy()
  expect(screen.getByText(messages.errors.craftNeeded)).toBeTruthy()
  expect(screen.getByText(t.incomplete)).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByLabelText(t.photo))
  expect(mocks.submitClass).not.toHaveBeenCalled()

  await press(t.saveDraft)
  expect(mocks.submitClass).toHaveBeenCalledWith(expect.objectContaining({ isSubmitted: false }))
})

test('the preview follows what is typed', async () => {
  show()
  await userEvent.type(screen.getByLabelText(t.name), 'เตาถ่าน')
  await userEvent.clear(screen.getByLabelText(t.price))
  await userEvent.type(screen.getByLabelText(t.price), '700')
  await press('Pottery')

  expect(screen.getByText('ขนมครกเตาถ่าน')).toBeTruthy()
  expect(screen.getByText('฿700')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Pottery' }).getAttribute('aria-pressed')).toBe('true')
})

test('keeps what was typed when saving fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.submitClass.mockRejectedValueOnce(new Error('offline'))
  show()
  await press(t.submit)
  expect(await screen.findByText(messages.errors.classFailed)).toBeTruthy()

  mocks.submitClass.mockResolvedValueOnce('signedOut')
  await press(t.saveDraft)
  expect(await screen.findByText(messages.errors.classSignedOut)).toBeTruthy()
  expect(mocks.push).not.toHaveBeenCalled()
})

test('an open class keeps its craft', () => {
  show(READY, { isOpen: true })
  expect(screen.getByText(t.craftFixed)).toBeTruthy()
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Cooking' }).disabled).toBe(true)
  expect(screen.queryByRole('button', { name: 'Pottery' })).toBeNull()
})

const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' })

test('adds a photo', async () => {
  mocks.shrinkPhoto.mockResolvedValue(new Blob(['small']))
  mocks.uploadPhoto.mockResolvedValue({ status: 'added', path: PHOTO })
  show({ ...READY, photo: '' })
  await userEvent.upload(screen.getByLabelText(t.photo), file)

  expect(await screen.findByLabelText(t.photoChange)).toBeTruthy()
  await press(t.submit)
  expect(mocks.submitClass).toHaveBeenCalledWith(expect.objectContaining({ form: READY }))
})

test('says why a photo could not be added', async () => {
  mocks.shrinkPhoto.mockResolvedValue(null)
  show({ ...READY, photo: '' })
  await userEvent.upload(screen.getByLabelText(t.photo), file)
  expect(await screen.findByText(t.photo_unreadable)).toBeTruthy()

  mocks.shrinkPhoto.mockResolvedValue(new Blob(['small']))
  mocks.uploadPhoto.mockResolvedValue({ status: 'limit' })
  await userEvent.upload(screen.getByLabelText(t.photo), file)
  expect(await screen.findByText(t.photo_limit)).toBeTruthy()
})

test('says so when there is no photo storage', () => {
  show(READY, { canUpload: false })
  expect(screen.getByText(t.noStorage)).toBeTruthy()
})
