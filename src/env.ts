import { z } from 'zod'

const MIN_SECRET_LENGTH = 32

/** Lines left empty in .env.local count as missing. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => value || undefined, schema.optional())

const envSchema = z
  .object({
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    BETTER_AUTH_SECRET: z.string().min(MIN_SECRET_LENGTH),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    // Only test keys are accepted until the project is ready for real money.
    STRIPE_SECRET_KEY: optional(
      z.string().regex(/^(sk|rk)_test_/, 'must be a test key, starting with sk_test_'),
    ),
    STRIPE_WEBHOOK_SECRET: optional(z.string().startsWith('whsec_')),
    /** Tests replace Stripe with a server on this computer. It can't point anywhere else. */
    STRIPE_API_URL: optional(z.url({ protocol: /^http$/, hostname: /^127\.0\.0\.1$/ })),
  })
  .refine((values) => !values.STRIPE_SECRET_KEY === !values.STRIPE_WEBHOOK_SECRET, {
    path: ['STRIPE_WEBHOOK_SECRET'],
    message: 'set both Stripe values, or neither',
  })

function readEnv() {
  const result = envSchema.safeParse(process.env)
  if (result.success) return result.data

  // Names and reasons only: values may be secrets.
  const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
  throw new Error(`Invalid environment variables:\n${problems.join('\n')}`)
}

export const env = readEnv()
