import { z } from 'zod'

/** 32 random bytes in base64url. */
export const transferTokenSchema = z.string().regex(/^[\w-]{43}$/)
