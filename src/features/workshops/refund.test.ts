import { describe, expect, test } from 'vitest'
import { getRefundDates, getRefundStage } from './refund'

const STARTS_AT = new Date('2027-01-09T03:00:00Z') // Sat 9 Jan, 10:00 in Bangkok

describe('getRefundStage', () => {
  test.each([
    ['2027-01-02T16:59:00Z', 'full'], // 2 Jan, 23:59
    ['2027-01-02T17:00:00Z', 'half'], // 3 Jan, 0:00
    ['2027-01-06T16:59:00Z', 'half'], // 6 Jan, 23:59
    ['2027-01-06T17:00:00Z', 'none'], // 7 Jan, 0:00
    ['2027-01-09T04:00:00Z', 'none'], // after it starts
  ])('at %s the refund is %s', (now, stage) => {
    expect(getRefundStage(STARTS_AT, new Date(now))).toBe(stage)
  })
})

test('getRefundDates gives the days shown in the design', () => {
  const dates = getRefundDates(STARTS_AT)

  expect(dates.lastFull.toISOString()).toBe('2027-01-02T03:00:00.000Z')
  expect(dates.firstHalf.toISOString()).toBe('2027-01-03T03:00:00.000Z')
  expect(dates.lastHalf.toISOString()).toBe('2027-01-06T03:00:00.000Z')
  expect(dates.firstNone.toISOString()).toBe('2027-01-07T03:00:00.000Z')
})
