// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps, ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { AccountScreen } from './account-screen'
import { PasswordSection } from './password-form'
import { ProfileForm } from './profile-form'

const mocks = vi.hoisted(() => ({
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  push: vi.fn(),
}))

vi.mock('./actions', () => ({ updateProfile: mocks.updateProfile }))
vi.mock('@/features/auth/auth-client', () => ({
  authClient: { changePassword: mocks.changePassword },
}))
vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/components/layout/tab-bar', () => ({ TabBar: () => null }))
vi.mock('@/i18n/navigation', () => ({
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
  useRouter: () => ({ push: mocks.push }),
}))

const t = messages.account
const PROFILE = { firstName: 'Fahsai', lastName: 'Jaidee', phone: '0812345678' }

const show = (ui: ReactNode) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const retype = async (label: string, value: string) => {
  await userEvent.clear(screen.getByLabelText(label))
  await userEvent.type(screen.getByLabelText(label), value)
}

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

describe('ProfileForm', () => {
  beforeEach(() => void show(<ProfileForm profile={PROFILE} email="fah@example.com" />))

  test('saves a clean phone number and says so', async () => {
    mocks.updateProfile.mockResolvedValue('saved')

    await retype('Phone', '089 999 9999')
    await press(t.save)

    expect(mocks.updateProfile).toHaveBeenCalledWith({ ...PROFILE, phone: '0899999999' })
    expect(await screen.findByText(t.saved)).toBeTruthy()
    expect(screen.queryByRole('button', { name: t.cancel })).toBeNull()
  })

  test('cancel brings back what was saved', async () => {
    await retype('First name', 'Nok')
    await press(t.cancel)

    expect(screen.getByLabelText<HTMLInputElement>('First name').value).toBe('Fahsai')
  })

  test('explains an empty name without sending it', async () => {
    await userEvent.clear(screen.getByLabelText('First name'))
    await press(t.save)

    expect(await screen.findByText(messages.errors.required)).toBeTruthy()
    expect(mocks.updateProfile).not.toHaveBeenCalled()
  })

  test('keeps what was typed when saving fails, and asks to log in again when needed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.updateProfile.mockRejectedValueOnce(new Error('offline'))
    await retype('First name', 'Nok')
    await press(t.save)
    expect(await screen.findByText(messages.errors.profileFailed)).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>('First name').value).toBe('Nok')

    mocks.updateProfile.mockResolvedValueOnce('signedOut')
    await press(t.save)
    expect(mocks.push).toHaveBeenCalledTimes(1)
  })

  test('nothing can be typed or cancelled while it is saving', async () => {
    let finish: (result: string) => void = () => {}
    mocks.updateProfile.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    await retype('First name', 'Nok')
    await press(t.save)

    expect(screen.getByLabelText<HTMLInputElement>('First name').readOnly).toBe(true)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: t.cancel }).disabled).toBe(true)

    finish('saved')
    expect(await screen.findByText(t.saved)).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>('First name').readOnly).toBe(false)
  })

  test('the email is shown but can’t be changed', () => {
    expect(screen.getByLabelText<HTMLInputElement>('Email').readOnly).toBe(true)
  })
})

describe('PasswordSection', () => {
  async function change() {
    show(<PasswordSection />)
    await press(t.changePassword)
    await userEvent.type(screen.getByLabelText(t.currentPassword), 'correct-horse')
    await userEvent.type(screen.getByLabelText(t.newPassword), 'battery-staple')
    await press(t.changePassword)
  }

  test('changes the password and closes the form', async () => {
    mocks.changePassword.mockResolvedValue({ error: null })
    await change()

    expect(await screen.findByText(t.passwordSaved)).toBeTruthy()
    expect(screen.queryByLabelText(t.currentPassword)).toBeNull()
  })

  test('the keyboard follows the form as it opens and closes', async () => {
    show(<PasswordSection />)
    expect(document.activeElement).toBe(document.body)

    await press(t.changePassword)
    expect(document.activeElement).toBe(screen.getByLabelText(t.currentPassword))

    await press(t.cancel)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: t.changePassword }))
  })

  test('can’t be cancelled once it is sent', async () => {
    mocks.changePassword.mockReturnValue(new Promise(() => {}))
    await change()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: t.cancel }).disabled).toBe(true)
  })

  test.each([
    [{ status: 400, code: 'INVALID_PASSWORD' }, messages.errors.passwordWrong],
    [{ status: 429 }, messages.errors.tooManyAttempts],
    [{ status: 500 }, messages.errors.passwordFailed],
  ])('explains %o', async (error, text) => {
    mocks.changePassword.mockResolvedValue({ error })
    await change()
    expect(await screen.findByText(text)).toBeTruthy()
  })

  test('someone who was logged out goes to the login page', async () => {
    mocks.changePassword.mockResolvedValue({ error: { status: 401 } })
    await change()
    expect(mocks.push).toHaveBeenCalledTimes(1)
  })
})

describe('AccountScreen', () => {
  const person = { fullName: 'Fahsai Jaidee', email: 'fah@example.com', crafts: [] }

  test('shows the way to teaching only to teachers', () => {
    show(
      <AccountScreen balanceSatang={85_000} {...person} waitingClasses={2} ownHouse="Baan Kanom" />,
    )
    expect(screen.getByRole('link', { name: /Switch to teaching/ }).getAttribute('href')).toBe(
      '/teach',
    )

    cleanup()
    show(<AccountScreen balanceSatang={85_000} {...person} waitingClasses={0} />)
    expect(screen.queryByRole('link', { name: /Switch to teaching/ })).toBeNull()
    expect(screen.getByText(t.noTickets)).toBeTruthy()
  })
})
