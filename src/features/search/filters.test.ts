import { describe, expect, test } from 'vitest'
import { getSearchPath, readFilters } from './filters'
import { getPeriodRange } from './period'

describe('the search in the web address', () => {
  test('survives a round trip', () => {
    const path = '/workshops?craft=pottery&province=Chiang+Mai&when=week&beginner=1&english=1'
    const query = Object.fromEntries(new URL(path, 'http://x').searchParams)

    expect(getSearchPath(readFilters(query))).toBe(path)
  })

  test('leaves out what it can’t read', () => {
    const odd = { craft: 'magic', province: '', when: ['week', 'month'], budget: 'yes', page: '2' }

    expect(getSearchPath(readFilters(odd))).toBe('/workshops')
  })
})

describe('getPeriodRange', () => {
  // 7 January 2027 is a Thursday.
  const range = (period: Parameters<typeof getPeriodRange>[0], now: string) => {
    const { from, to } = getPeriodRange(period, new Date(now))
    return [from.toISOString(), to.toISOString()]
  }

  test('this weekend is the coming Saturday and Sunday in Bangkok', () => {
    const weekend = ['2027-01-08T17:00:00.000Z', '2027-01-10T17:00:00.000Z']

    expect(range('weekend', '2027-01-07T03:00:00Z')).toEqual(weekend)
    expect(range('weekend', '2027-01-04T03:00:00Z')).toEqual(weekend)
  })

  test('during the weekend, it is what is left of it', () => {
    // Saturday 00:30 in Bangkok, still Friday in London.
    const saturday = '2027-01-08T17:30:00.000Z'
    const sunday = '2027-01-10T10:00:00.000Z'

    expect(range('weekend', saturday)).toEqual([saturday, '2027-01-10T17:00:00.000Z'])
    expect(range('weekend', sunday)).toEqual([sunday, '2027-01-10T17:00:00.000Z'])
  })

  test('a week and a month count from today', () => {
    const now = '2027-01-07T03:00:00.000Z'

    expect(range('week', now)).toEqual([now, '2027-01-13T17:00:00.000Z'])
    expect(range('month', now)).toEqual([now, '2027-02-05T17:00:00.000Z'])
  })
})
