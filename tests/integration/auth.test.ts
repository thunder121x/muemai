import { eq, sql } from 'drizzle-orm'
import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { closeDb, db } from '@/db/client'
import { account, rateLimit, session, user } from '@/db/schema'
import { auth } from '@/features/auth/auth'

const ORIGIN = 'http://localhost:3000'

const newUser = {
  name: 'ฟ้าใส',
  lastName: 'ใจดี',
  email: 'fahsai@example.com',
  phone: '081 234 5678',
  password: 'correct-horse',
  acceptedTerms: true,
}

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  auth.handler(
    new Request(`${ORIGIN}/api/auth${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: ORIGIN, ...headers },
      body: JSON.stringify(body),
    }),
  )

const cookieFrom = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ')

beforeEach(async () => {
  await db.delete(user)
  await db.delete(rateLimit)
})

afterAll(closeDb)

describe('sign up', () => {
  test('saves a clean profile and starts a session', async () => {
    const response = await post('/sign-up/email', { ...newUser, email: 'Fahsai@Example.com' })

    expect(response.status).toBe(200)
    expect(cookieFrom(response)).not.toBe('')

    const [saved] = await db.select().from(user)
    expect(saved).toMatchObject({
      name: 'ฟ้าใส',
      lastName: 'ใจดี',
      email: 'fahsai@example.com',
      phone: '0812345678',
      gender: null,
      birthDate: null,
    })
    expect(saved?.termsAcceptedAt.getTime()).toBeGreaterThan(Date.now() - 60_000)
  })

  test('saves the optional details when given', async () => {
    await post('/sign-up/email', { ...newUser, gender: 'other', birthDate: '1999-04-13' })

    const [saved] = await db.select().from(user)
    expect(saved).toMatchObject({ gender: 'other', birthDate: '1999-04-13' })
  })

  test('stores a hash, never the password', async () => {
    await post('/sign-up/email', newUser)

    const [saved] = await db.select().from(account)
    expect(saved?.password).toBeTruthy()
    expect(saved?.password).not.toContain(newUser.password)
  })

  test.each([
    ['a missing name', { name: ' ' }],
    ['a bad phone number', { phone: '123' }],
    ['a short password', { password: 'short' }],
    ['terms not accepted', { acceptedTerms: false }],
    ['an unknown gender', { gender: 'robot' }],
  ])('refuses %s, even when the browser is skipped', async (_, change) => {
    const response = await post('/sign-up/email', { ...newUser, ...change })

    expect(response.status).toBe(400)
    expect(await db.$count(user)).toBe(0)
  })

  test('treats empty optional details as not given', async () => {
    const response = await post('/sign-up/email', { ...newUser, gender: '', birthDate: '' })

    const [saved] = await db.select().from(user)
    expect(response.status).toBe(200)
    expect(saved).toMatchObject({ gender: null, birthDate: null })
  })

  test('refuses a visitor who sets their own consent time', async () => {
    const response = await post('/sign-up/email', { ...newUser, termsAcceptedAt: '2001-01-01' })

    expect(response.status).toBe(400)
    expect(await db.$count(user)).toBe(0)
  })

  test('ignores a verified flag and a picture sent by the visitor', async () => {
    const response = await post('/sign-up/email', {
      ...newUser,
      emailVerified: true,
      image: 'javascript:alert(1)',
    })

    const [saved] = await db.select().from(user)
    expect(response.status).toBe(200)
    expect(saved).toMatchObject({ emailVerified: false, image: null })
  })

  test('a failure halfway leaves no user behind and no personal data in the logs', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    await db.execute(sql`alter table account add constraint always_fails check (false) not valid`)

    try {
      const response = await post('/sign-up/email', newUser)
      const output = JSON.stringify(log.mock.calls) + (await response.text())

      expect(response.ok).toBe(false)
      expect(await db.$count(user)).toBe(0)
      expect(log).toHaveBeenCalled()
      expect(output).not.toContain(newUser.email)
      expect(output).not.toContain('0812345678')
    } finally {
      await db.execute(sql`alter table account drop constraint always_fails`)
      log.mockRestore()
    }
  })

  test('refuses an email that already has an account', async () => {
    await post('/sign-up/email', newUser)
    const response = await post('/sign-up/email', { ...newUser, email: 'FAHSAI@example.com' })

    expect(response.status).toBe(422)
    expect(await db.$count(user)).toBe(1)
  })
})

describe('sign in', () => {
  beforeEach(async () => {
    await post('/sign-up/email', newUser)
    await db.delete(session)
  })

  test('starts a session that hides private fields', async () => {
    const response = await post('/sign-in/email', {
      email: newUser.email,
      password: newUser.password,
    })
    const current = await auth.api.getSession({
      headers: new Headers({ cookie: cookieFrom(response) }),
    })

    expect(response.status).toBe(200)
    expect(current?.user).toMatchObject({ name: 'ฟ้าใส', lastName: 'ใจดี' })
    expect(current?.user).not.toHaveProperty('phone')
    expect(current?.user).not.toHaveProperty('birthDate')
  })

  test('answers a wrong password and an unknown email the same way', async () => {
    const wrongPassword = await post('/sign-in/email', {
      email: newUser.email,
      password: 'wrong-password',
    })
    const unknownEmail = await post('/sign-in/email', {
      email: 'nobody@example.com',
      password: 'wrong-password',
    })

    expect(wrongPassword.status).toBe(401)
    expect(unknownEmail.status).toBe(401)
    expect(await wrongPassword.json()).toEqual(await unknownEmail.json())
  })

  test('sign out ends the session in the database', async () => {
    const response = await post('/sign-in/email', {
      email: newUser.email,
      password: newUser.password,
    })
    await post('/sign-out', {}, { cookie: cookieFrom(response) })

    expect(await db.$count(session)).toBe(0)
  })

  test('profile updates are switched off until they are validated', async () => {
    const response = await post('/sign-in/email', {
      email: newUser.email,
      password: newUser.password,
    })
    const update = await post(
      '/update-user',
      { phone: 'nonsense' },
      { cookie: cookieFrom(response) },
    )
    const [saved] = await db.select().from(user).where(eq(user.email, newUser.email))

    expect(update.status).toBe(404)
    expect(saved?.phone).toBe('0812345678')
  })

  test.each(['/revoke-sessions', '/request-password-reset', '/sign-in/social'])(
    '%s stays off until a screen needs it',
    async (path) => {
      expect((await post(path, {})).status).toBe(404)
    },
  )
})

describe('changing the password', () => {
  const signIn = (password: string) => post('/sign-in/email', { email: newUser.email, password })
  const change = (cookie: string, body: object) => post('/change-password', body, { cookie })

  test('needs the old one, and logs out every other device', async () => {
    await post('/sign-up/email', newUser)
    const cookie = cookieFrom(await signIn(newUser.password))

    const wrong = await change(cookie, { currentPassword: 'nope', newPassword: 'battery-staple' })
    expect(wrong.status).toBe(400)
    expect(await db.$count(session)).toBe(2)

    // The other devices are logged out even when the request asks for something else.
    const changed = await change(cookie, {
      currentPassword: newUser.password,
      newPassword: 'battery-staple',
      revokeOtherSessions: false,
    })
    expect(changed.status).toBe(200)
    expect(await db.$count(session)).toBe(1)
    expect((await signIn(newUser.password)).status).toBe(401)
    expect((await signIn('battery-staple')).status).toBe(200)
  })

  test('refuses a short password and visitors who are not logged in', async () => {
    await post('/sign-up/email', newUser)
    const cookie = cookieFrom(await signIn(newUser.password))
    const body = { currentPassword: newUser.password, newPassword: 'short' }

    expect((await change(cookie, body)).status).toBe(400)
    expect((await change('', { ...body, newPassword: 'battery-staple' })).status).toBe(401)
  })
})
