import { describe, expect, test } from 'vitest'
import { getSafeRedirect } from './safe-redirect'

describe('getSafeRedirect', () => {
  test('keeps a path inside the site, with its query', () => {
    expect(getSafeRedirect('/workshops?craft=pottery')).toBe('/workshops?craft=pottery')
  })

  test.each([
    undefined,
    '',
    'workshops',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/.//evil.example',
    'javascript:alert(1)',
  ])('falls back to home for %j', (value) => {
    expect(getSafeRedirect(value)).toBe('/')
  })

  test('falls back to home when the parameter is repeated', () => {
    expect(getSafeRedirect(['/workshops', '/about'])).toBe('/')
  })
})
