import { beforeEach, describe, expect, test, vi } from 'vitest'
import { decide } from '@/features/admin/actions'
import { uploadPhoto } from '@/features/photos/actions'
import { submitClass } from '@/features/teach/classes/actions'
import { EMPTY_CLASS } from '@/features/teach/classes/class-form'

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  saveClass: vi.fn(),
  getIsAdmin: vi.fn(),
  decideClass: vi.fn(),
  getOwnHouse: vi.fn(),
  addPhoto: vi.fn(),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))
vi.mock('@/features/teach/queries', () => ({ getOwnHouse: mocks.getOwnHouse }))
vi.mock('@/features/photos/add-photo', () => ({ addPhoto: mocks.addPhoto }))
vi.mock('@/features/admin/admins', () => ({ getIsAdmin: mocks.getIsAdmin }))
vi.mock('@/features/teach/classes/save-class', async (load) => ({
  ...(await load<object>()),
  saveClass: mocks.saveClass,
}))
vi.mock('@/features/admin/review-class', async (load) => ({
  ...(await load<object>()),
  decideClass: mocks.decideClass,
}))

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.getSession.mockResolvedValue({ user: { id: 'fah' } })
})

describe('submitClass', () => {
  const draft = { form: EMPTY_CLASS, isSubmitted: false }

  test('saves for the person who is logged in, and nobody else', async () => {
    mocks.saveClass.mockResolvedValue('class-1')
    expect(await submitClass({ ...draft, userId: 'nok' })).toBe('saved')
    expect(mocks.saveClass).toHaveBeenCalledWith(expect.objectContaining({ userId: 'fah' }))
  })

  test('refuses an unfinished class, visitors and classes of others', async () => {
    expect(await submitClass({ ...draft, isSubmitted: true })).toBe('failed')
    mocks.saveClass.mockResolvedValue(null)
    expect(await submitClass(draft)).toBe('failed')
    mocks.saveClass.mockRejectedValue(new Error('down'))
    expect(await submitClass(draft)).toBe('failed')
    mocks.getSession.mockResolvedValue(null)
    expect(await submitClass(draft)).toBe('signedOut')
  })
})

describe('decide', () => {
  const approve = { id: crypto.randomUUID(), revision: crypto.randomUUID(), decision: 'approve' }

  test('only works for admins', async () => {
    mocks.getIsAdmin.mockResolvedValue(false)
    expect(await decide(approve)).toBe('failed')
    mocks.getSession.mockResolvedValue(null)
    expect(await decide(approve)).toBe('failed')
    expect(mocks.decideClass).not.toHaveBeenCalled()
  })

  test('says when the class changed, and needs a reason to send it back', async () => {
    mocks.getIsAdmin.mockResolvedValue(true)
    mocks.decideClass.mockResolvedValueOnce(true).mockResolvedValueOnce(false)
    expect(await decide(approve)).toBe('decided')
    expect(await decide(approve)).toBe('changed')
    expect(await decide({ ...approve, decision: 'return', reason: ' ' })).toBe('failed')
    mocks.decideClass.mockRejectedValue(new Error('down'))
    expect(await decide(approve)).toBe('failed')
  })
})

describe('uploadPhoto', () => {
  const upload = (bytes = 10) => {
    const form = new FormData()
    form.set('photo', new File([new Uint8Array(bytes)], 'photo.jpg'))
    return uploadPhoto(form)
  }

  test('is only for teachers, and not for huge files', async () => {
    mocks.getOwnHouse.mockResolvedValue({ id: 'house' })
    mocks.addPhoto.mockResolvedValue({ status: 'limit' })
    expect(await upload()).toEqual({ status: 'limit' })
    expect(await upload(4_000_000)).toEqual({ status: 'unreadable' })
    expect(await uploadPhoto(new FormData())).toEqual({ status: 'unreadable' })

    mocks.addPhoto.mockClear()
    mocks.getOwnHouse.mockResolvedValue(null)
    expect(await upload()).toEqual({ status: 'failed' })
    mocks.getOwnHouse.mockRejectedValue(new Error('down'))
    expect(await upload()).toEqual({ status: 'failed' })
    mocks.getSession.mockResolvedValue(null)
    expect(await upload()).toEqual({ status: 'signedOut' })
    expect(mocks.addPhoto).not.toHaveBeenCalled()
  })
})
