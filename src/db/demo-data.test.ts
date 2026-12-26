import { expect, test } from 'vitest'
import { getDemoRounds } from './demo-data'

const SATURDAY_AT_TEN = { weekday: 6, hour: 10, weeksAhead: 0, durationHours: 3 }

test('starts on the next Saturday at 10:00 in Bangkok, then weekly', () => {
  const [first, second] = getDemoRounds(SATURDAY_AT_TEN, new Date('2027-01-05T12:00:00Z'))

  expect(first?.startsAt.toISOString()).toBe('2027-01-09T03:00:00.000Z')
  expect(first?.endsAt.toISOString()).toBe('2027-01-09T06:00:00.000Z')
  expect(second?.startsAt.toISOString()).toBe('2027-01-16T03:00:00.000Z')
})

test('uses the Bangkok day when it is already Saturday there but Friday in UTC', () => {
  const [first] = getDemoRounds(SATURDAY_AT_TEN, new Date('2027-01-08T20:00:00Z'))

  expect(first?.startsAt.toISOString()).toBe('2027-01-16T03:00:00.000Z')
})
