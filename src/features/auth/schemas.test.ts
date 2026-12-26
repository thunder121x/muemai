import { describe, expect, test } from 'vitest'
import { signInSchema, signUpBodySchema, signUpSchema } from './schemas'

const validSignUp = {
  firstName: 'ฟ้าใส',
  lastName: 'ใจดี',
  email: 'fahsai@example.com',
  phone: '081 234 5678',
  password: 'correct-horse',
  gender: '',
  birthDate: '',
  acceptedTerms: true,
}

const messageFor = (input: unknown, field: string) =>
  signUpSchema.safeParse(input).error?.issues.find((issue) => issue.path[0] === field)?.message

describe('signUpSchema', () => {
  test('cleans up valid input', () => {
    const result = signUpSchema.parse({
      ...validSignUp,
      firstName: ' ฟ้าใส ',
      email: 'Fahsai@Example.com ',
    })

    expect(result).toEqual({
      firstName: 'ฟ้าใส',
      lastName: 'ใจดี',
      email: 'fahsai@example.com',
      phone: '0812345678',
      password: 'correct-horse',
      gender: undefined,
      birthDate: undefined,
      acceptedTerms: true,
    })
  })

  test('accepts an international phone number', () => {
    expect(signUpSchema.parse({ ...validSignUp, phone: '+44 20 7946-0958' }).phone).toBe(
      '+442079460958',
    )
  })

  test.each([
    ['firstName', '   ', 'required'],
    ['lastName', '', 'required'],
    ['email', 'fahsai', 'emailInvalid'],
    ['phone', '12345', 'phoneInvalid'],
    ['phone', 'call me', 'phoneInvalid'],
    ['password', '1234567', 'passwordTooShort'],
    ['password', 'a'.repeat(129), 'tooLong'],
    ['firstName', 'a'.repeat(81), 'tooLong'],
    ['gender', 'robot', 'invalid'],
    ['birthDate', '2999-01-01', 'birthDateInvalid'],
    ['birthDate', '1899-12-31', 'birthDateInvalid'],
    ['birthDate', '2001-02-30', 'birthDateInvalid'],
    ['acceptedTerms', false, 'termsRequired'],
  ])('rejects %s = %j', (field, value, message) => {
    expect(messageFor({ ...validSignUp, [field]: value }, field)).toBe(message)
  })
})

test('signUpBodySchema applies the same rules to the API field names', () => {
  const { firstName, ...rest } = validSignUp

  expect(signUpBodySchema.parse({ ...rest, name: firstName }).name).toBe('ฟ้าใส')
  expect(signUpBodySchema.safeParse({ ...rest, name: '' }).success).toBe(false)
})

test('signInSchema only checks that a password was typed', () => {
  expect(signInSchema.safeParse({ email: 'a@example.com', password: 'short' }).success).toBe(true)
  expect(signInSchema.safeParse({ email: 'a@example.com', password: '' }).success).toBe(false)
})
