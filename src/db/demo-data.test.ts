import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { CRAFTS } from '@/features/workshops/crafts'
import { DEMO_HOUSES, DEMO_WORKSHOPS, getDemoRounds } from './demo-data'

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

test('has ten classes for every craft, each with its own address and title', () => {
  for (const craft of CRAFTS) {
    expect(DEMO_WORKSHOPS.filter((workshop) => workshop.craft === craft)).toHaveLength(10)
  }
  for (const key of ['slug', 'titleTh', 'titleEn'] as const) {
    expect(new Set(DEMO_WORKSHOPS.map((workshop) => workshop[key])).size).toBe(
      DEMO_WORKSHOPS.length,
    )
  }
  expect(new Set(DEMO_HOUSES.map(({ slug }) => slug)).size).toBe(DEMO_HOUSES.length)
})

test('no house teaches two classes on the same day', () => {
  const days = DEMO_WORKSHOPS.map(
    ({ houseSlug, firstRound }) => `${houseSlug} ${firstRound.weekday}`,
  )

  expect(new Set(days).size).toBe(days.length)
})

test('has a class for every craft, in a house that exists', () => {
  const houses = DEMO_HOUSES.map(({ slug }) => slug)

  expect(new Set(DEMO_WORKSHOPS.map(({ craft }) => craft))).toEqual(new Set(CRAFTS))
  for (const { houseSlug, imagePath } of DEMO_WORKSHOPS) {
    expect(houses).toContain(houseSlug)
    expect(existsSync(`public${imagePath}`), imagePath).toBe(true)
  }
})
