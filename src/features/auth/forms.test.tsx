// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { SessionRefresh } from './session-refresh'
import { SignInForm } from './sign-in-form'
import { SignOutButton } from './sign-out-button'
import { SignUpForm } from './sign-up-form'

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  router: { replace: vi.fn(), refresh: vi.fn() },
}))

vi.mock('./auth-client', () => ({
  authClient: {
    signIn: { email: mocks.signIn },
    signUp: { email: mocks.signUp },
    signOut: mocks.signOut,
    getSession: mocks.getSession,
  },
}))

vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
  useRouter: () => mocks.router,
}))

const show = (ui: ReactNode) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )

const type = (label: string, value: string) => userEvent.type(screen.getByLabelText(label), value)
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

describe('SignInForm', () => {
  async function submitLogin() {
    show(<SignInForm next="/tickets" />)
    await type('Email', 'Fahsai@example.com')
    await type('Password', 'correct-horse')
    await press('Log in')
  }

  test('goes to the next page after a successful login', async () => {
    mocks.signIn.mockResolvedValue({ error: null })

    await submitLogin()

    expect(mocks.signIn).toHaveBeenCalledWith({
      email: 'fahsai@example.com',
      password: 'correct-horse',
    })
    expect(mocks.router.replace).toHaveBeenCalledWith('/tickets')
  })

  test('sends nothing when fields are empty', async () => {
    show(<SignInForm next="/" />)

    await press('Log in')

    expect(await screen.findByText(messages.errors.required)).toBeVisible()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(mocks.signIn).not.toHaveBeenCalled()
  })

  test.each([
    [401, messages.errors.wrongCredentials],
    [429, messages.errors.tooManyAttempts],
    [500, messages.errors.signInFailed],
  ])('explains a %i response', async (status, text) => {
    mocks.signIn.mockResolvedValue({ error: { status } })

    await submitLogin()

    expect(await screen.findByText(text)).toBeVisible()
    expect(mocks.router.replace).not.toHaveBeenCalled()
  })
})

describe('SignInForm connection and links', () => {
  test('explains a lost connection and lets the visitor retry', async () => {
    mocks.signIn.mockRejectedValue(new TypeError('Failed to fetch'))
    show(<SignInForm next="/" />)

    await type('Email', 'fahsai@example.com')
    await type('Password', 'correct-horse')
    await press('Log in')

    expect(await screen.findByText(messages.errors.connectionLost)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
  })

  test('keeps the next page when switching to sign up', () => {
    show(<SignInForm next="/tickets" />)

    expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute(
      'href',
      '/signup?next=%2Ftickets',
    )
  })
})

describe('SignUpForm', () => {
  async function submitSignUp(next = '/') {
    show(<SignUpForm next={next} />)
    await type('First name', 'Fahsai')
    await type('Last name', 'Jaidee')
    await type('Email', 'fahsai@example.com')
    await type('Phone', '081 234 5678')
    await type('Password', 'correct-horse')
    await userEvent.click(screen.getByRole('checkbox'))
    await press('Sign up')
  }

  test('sends clean values and goes home', async () => {
    mocks.signUp.mockResolvedValue({ error: null })

    await submitSignUp()

    expect(mocks.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Fahsai', phone: '0812345678', acceptedTerms: true }),
    )
    expect(mocks.router.replace).toHaveBeenCalledWith('/')
  })

  test('returns to the page that asked for an account', async () => {
    mocks.signUp.mockResolvedValue({ error: null })

    await submitSignUp('/tickets')

    expect(mocks.router.replace).toHaveBeenCalledWith('/tickets')
  })

  test('explains a lost connection', async () => {
    mocks.signUp.mockRejectedValue(new TypeError('Failed to fetch'))

    await submitSignUp()

    expect(await screen.findByText(messages.errors.connectionLost)).toBeVisible()
  })

  test('says that made-up details are fine', () => {
    show(<SignUpForm next="/" />)
    expect(screen.getByText(messages.demo.signUp)).toBeVisible()
  })

  test('asks for consent before creating an account', async () => {
    show(<SignUpForm next="/" />)

    await press('Sign up')

    expect(await screen.findByText(messages.errors.termsRequired)).toBeVisible()
    expect(mocks.signUp).not.toHaveBeenCalled()
  })

  test.each([
    [{ status: 422, code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' }, messages.errors.emailTaken],
    [{ status: 429 }, messages.errors.tooManyAttempts],
    [{ status: 500 }, messages.errors.signUpFailed],
  ])('explains %j', async (error, text) => {
    mocks.signUp.mockResolvedValue({ error })

    await submitSignUp()

    expect(await screen.findByText(text)).toBeVisible()
  })
})

describe('SignOutButton', () => {
  test('goes to the home page after logging out', async () => {
    mocks.signOut.mockResolvedValue({ error: null })
    show(<SignOutButton />)

    await press('Log out')

    expect(mocks.router.replace).toHaveBeenCalledWith('/')
    expect(mocks.router.refresh).toHaveBeenCalled()
  })

  test('says so when logging out fails', async () => {
    mocks.signOut.mockResolvedValue({ error: { status: 500 } })
    show(<SignOutButton />)

    await press('Log out')

    expect(await screen.findByRole('alert')).toHaveTextContent(messages.errors.signOutFailed)
  })

  test('can be pressed again after a lost connection', async () => {
    mocks.signOut.mockRejectedValue(new TypeError('Failed to fetch'))
    show(<SignOutButton />)

    await press('Log out')

    expect(await screen.findByRole('alert')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()
  })
})

describe('SessionRefresh', () => {
  test('asks the server to renew the session once', () => {
    mocks.getSession.mockResolvedValue({ data: null })

    show(<SessionRefresh />)

    expect(mocks.getSession).toHaveBeenCalledTimes(1)
  })
})
