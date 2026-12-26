import { DrizzleQueryError } from 'drizzle-orm'
import { describe, expect, test } from 'vitest'
import { describeError, hideQueryValues } from './describe-error'

describe('describeError', () => {
  test('keeps what helps debugging and drops the values in a failed query', () => {
    const cause = Object.assign(new Error('violates check constraint "user_check"'), {
      code: '23514',
      detail: 'Failing row contains (fahsai@example.com).',
    })
    const error = new DrizzleQueryError('insert into "user"', ['fahsai@example.com'], cause)

    const text = JSON.stringify(describeError(error))

    expect(text).toContain('insert into')
    expect(text).toContain('23514')
    expect(text).toContain('user_check')
    expect(text).not.toContain('fahsai@example.com')
  })

  test('names a thrown value that is not an error without printing it', () => {
    expect(describeError('fahsai@example.com')).toEqual({ name: 'string' })
  })
})

test('hideQueryValues leaves ordinary messages alone', () => {
  expect(hideQueryValues('Invalid password')).toBe('Invalid password')
})
