import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import type { z } from 'zod'
import { db } from '@/db/client'
import * as schema from '@/db/schema'
import { env } from '@/env'
import { describeError, hideQueryValues } from '@/lib/describe-error'
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  passwordChangeBodySchema,
  signInSchema,
  signUpBodySchema,
} from './schemas'

const BODY_SCHEMAS: Readonly<Record<string, z.ZodType<Record<string, unknown>>>> = {
  '/sign-in/email': signInSchema,
  '/sign-up/email': signUpBodySchema,
  '/change-password': passwordChangeBodySchema,
}

/** Better Auth ships many more. Add one here together with the screen that needs it. */
const OPEN_PATHS: ReadonlySet<string> = new Set([
  ...Object.keys(BODY_SCHEMAS),
  '/get-session',
  '/sign-out',
])

const PASSWORD_ATTEMPTS = { window: 60, max: 5 }

/** The browser validates too, but requests can skip the browser. */
const checkRequest = createAuthMiddleware(async (ctx) => {
  if (!OPEN_PATHS.has(ctx.path)) throw new APIError('NOT_FOUND')

  const bodySchema = BODY_SCHEMAS[ctx.path]
  if (!bodySchema) return

  const result = bodySchema.safeParse(ctx.body)
  if (!result.success) {
    throw new APIError('BAD_REQUEST', { code: 'INVALID_INPUT', message: 'Invalid input' })
  }

  return { context: { body: { ...ctx.body, ...result.data } } }
})

export const auth = betterAuth({
  appName: 'Muemai',
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: 'pg', schema, transaction: true }),
  telemetry: { enabled: false },
  logger: {
    log: (level, message, ...details) =>
      (level === 'error' ? console.error : console.warn)(
        `[auth] ${hideQueryValues(message)}`,
        ...details.map(describeError),
      ),
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
  },
  // On in production. Kept in the database so every server instance shares the counts.
  rateLimit: {
    storage: 'database',
    customRules: {
      '/sign-in/email': PASSWORD_ATTEMPTS,
      '/sign-up/email': PASSWORD_ATTEMPTS,
      '/change-password': PASSWORD_ATTEMPTS,
    },
  },
  user: {
    additionalFields: {
      lastName: { type: 'string', required: true },
      phone: { type: 'string', required: true, returned: false },
      gender: { type: 'string', required: false, returned: false },
      birthDate: { type: 'string', required: false, returned: false },
      termsAcceptedAt: { type: 'date', required: false, input: false, returned: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Sign-up is refused without consent, so reaching this point means it was given.
        before: async (user) => ({
          data: {
            ...user,
            // Better Auth restores the raw "" when validation turns it into undefined.
            gender: user.gender || null,
            birthDate: user.birthDate || null,
            // Pictures can't be uploaded yet, so any value came from outside the form.
            image: null,
            termsAcceptedAt: new Date(),
          },
        }),
      },
    },
  },
  hooks: { before: checkRequest },
})
