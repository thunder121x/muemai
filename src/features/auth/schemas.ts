import { z } from 'zod'

export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128
const NAME_MAX = 80
const EMAIL_MAX = 254
const EARLIEST_BIRTH_DATE = '1900-01-01'
const PHONE_PATTERN = /^\+?\d{9,15}$/
const PHONE_SEPARATORS = /[\s()-]/g

export const GENDERS = ['female', 'male', 'other'] as const

/** Every message is a key under `errors` in messages/*.json. */
export type FieldErrorKey =
  | 'birthDateInvalid'
  | 'emailInvalid'
  | 'invalid'
  | 'passwordTooShort'
  | 'phoneInvalid'
  | 'required'
  | 'termsRequired'
  | 'tooLong'

const key = (name: FieldErrorKey) => name

const isPastDate = (value: string) =>
  value >= EARLIEST_BIRTH_DATE && value <= new Date().toISOString().slice(0, 10)

export const personName = z.string().trim().min(1, key('required')).max(NAME_MAX, key('tooLong'))

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(EMAIL_MAX, key('tooLong'))
  .pipe(z.email(key('emailInvalid')))

export const phoneNumber = z
  .string()
  .transform((value) => value.replace(PHONE_SEPARATORS, ''))
  .pipe(z.string().regex(PHONE_PATTERN, key('phoneInvalid')))

const newPassword = z
  .string()
  .min(PASSWORD_MIN, key('passwordTooShort'))
  .max(PASSWORD_MAX, key('tooLong'))

const signUpFields = {
  lastName: personName,
  email,
  phone: phoneNumber,
  password: newPassword,
  // An untouched optional control sends "", which means "not given".
  gender: z
    .union([z.literal('').transform(() => undefined), z.enum(GENDERS)], key('invalid'))
    .optional(),
  birthDate: z
    .union([
      z.literal('').transform(() => undefined),
      z.iso.date(key('birthDateInvalid')).refine(isPastDate, key('birthDateInvalid')),
    ])
    .optional(),
  acceptedTerms: z.literal(true, key('termsRequired')),
}

/** What the sign-up form collects. */
export const signUpSchema = z.object({ firstName: personName, ...signUpFields })

/** The same data as sent to the server, where Better Auth calls the first name `name`. */
export const signUpBodySchema = z.object({ name: personName, ...signUpFields })

export const signInSchema = z.object({
  email,
  password: z.string().min(1, key('required')).max(PASSWORD_MAX, key('tooLong')),
})

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, key('required')).max(PASSWORD_MAX, key('tooLong')),
  newPassword,
})

/** Other devices are always logged out, in case someone else knew the old password. */
export const passwordChangeBodySchema = passwordChangeSchema.transform((values) => ({
  ...values,
  revokeOtherSessions: true,
}))

export type PasswordChange = z.output<typeof passwordChangeSchema>
export type SignUpInput = z.input<typeof signUpSchema>
export type SignUpValues = z.output<typeof signUpSchema>
export type SignInInput = z.input<typeof signInSchema>
export type SignInValues = z.output<typeof signInSchema>
