import { z } from 'zod'

const MIN_SECRET_LENGTH = 32

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  BETTER_AUTH_SECRET: z.string().min(MIN_SECRET_LENGTH),
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
})

function readEnv() {
  const result = envSchema.safeParse(process.env)
  if (result.success) return result.data

  // Names and reasons only: values may be secrets.
  const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
  throw new Error(`Invalid environment variables:\n${problems.join('\n')}`)
}

export const env = readEnv()
