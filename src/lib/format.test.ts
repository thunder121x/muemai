import { describe, expect, test } from 'vitest'
import {
  formatBaht,
  formatDay,
  formatDayRange,
  formatMonth,
  formatRoundStart,
  formatTime,
  formatWeekday,
} from './format'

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

describe('parts of a date', () => {
  const start = new Date('2027-01-09T03:00:00Z')

  test('formats the day, weekday and time on their own', () => {
    expect(formatDay(start, 'th')).toBe('9 ม.ค.')
    expect(formatDay(start, 'en')).toBe('9 Jan')
    expect(formatWeekday(start, 'th')).toBe('ส.')
    expect(formatWeekday(start, 'en')).toBe('Sat')
    expect(formatTime(start)).toBe('10:00')
  })
})

test('formatMonth names the year only when it is another one', () => {
  // Already January in Thailand.
  const month = new Date('2026-12-31T17:00:00Z')
  expect(formatMonth(month, 'th', new Date('2027-03-01T00:00:00Z'))).toBe('ม.ค.')
  expect(formatMonth(month, 'th', new Date('2026-12-31T00:00:00Z'))).toBe('ม.ค. 2570')
  expect(formatMonth(month, 'en', new Date('2028-03-01T00:00:00Z'))).toBe('Jan 2027')
})

describe('formatDayRange', () => {
  test('names the month once when both days share it', () => {
    const range = [new Date('2027-01-03T03:00:00Z'), new Date('2027-01-06T03:00:00Z')] as const
    expect(formatDayRange(...range, 'th')).toEqual({ from: '3', to: '6 ม.ค.' })
  })

  test('names both months when they differ', () => {
    const range = [new Date('2027-01-30T03:00:00Z'), new Date('2027-02-02T03:00:00Z')] as const
    expect(formatDayRange(...range, 'en')).toEqual({ from: '30 Jan', to: '2 Feb' })
  })
})
