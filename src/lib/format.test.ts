import { describe, expect, test } from 'vitest'
import { formatBaht, formatRoundStart } from './format'

describe('formatBaht', () => {
  test('shows whole baht without decimals', () => {
    expect(formatBaht(65_000)).toBe('฿650')
  })

  test('groups thousands', () => {
    expect(formatBaht(120_000)).toBe('฿1,200')
  })

  test('shows satang when there are any', () => {
    expect(formatBaht(65_050)).toBe('฿650.50')
  })
})

describe('formatRoundStart', () => {
  test('matches the Thai design copy', () => {
    expect(formatRoundStart(new Date('2027-01-09T03:00:00Z'), 'th')).toBe('ส. 9 ม.ค. 10:00 น.')
    expect(formatRoundStart(new Date('2027-01-10T02:00:00Z'), 'th')).toBe('อา. 10 ม.ค. 9:00 น.')
  })

  test('formats English', () => {
    expect(formatRoundStart(new Date('2027-01-09T03:00:00Z'), 'en')).toBe('Sat 9 Jan, 10:00')
  })

  test('uses the Bangkok day, not the UTC day', () => {
    expect(formatRoundStart(new Date('2027-01-08T18:00:00Z'), 'en')).toBe('Sat 9 Jan, 1:00')
  })
})
