import { afterAll, beforeEach, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import { bookings, houses, user, workshopRounds, workshops } from '@/db/schema'
import { getIncome } from '@/features/teach/income/queries'

const NOW = new Date('2027-02-10T05:00:00Z')
const PRICE = 65_000

let houseId: string
let workshopIds: string[]

async function clear() {
  await db.delete(bookings)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

async function addRound(
  startsAt: string,
  change: Partial<typeof workshopRounds.$inferInsert> = {},
) {
  const start = new Date(startsAt)
  const [round] = await db
    .insert(workshopRounds)
    .values({
      workshopId: workshopIds[0]!,
      startsAt: start,
      endsAt: new Date(start.getTime() + 3 * 3_600_000),
      capacity: 8,
      ...change,
    })
    .returning()
  return round!.id
}

const book = (roundId: string, change: Partial<typeof bookings.$inferInsert> = {}) =>
  db.insert(bookings).values({
    userId: 'fah',
    roundId,
    status: 'confirmed',
    people: 2,
    priceSatang: PRICE,
    heldUntil: NOW,
    ...change,
  })

const income = (month?: string, now = NOW) => getIncome({ houseId, locale: 'en', month, now })

beforeEach(async () => {
  await clear()
  await db.insert(user).values({
    id: 'fah',
    name: 'fah',
    lastName: 'Jaidee',
    email: 'fah@example.com',
    phone: '0812345678',
    termsAcceptedAt: NOW,
  })
  const place = { districtTh: 'เมือง', districtEn: 'Mueang', provinceTh: 'เลย', provinceEn: 'Loei' }
  const added = await db
    .insert(houses)
    .values([
      { slug: 'baan', nameTh: 'บ้าน', nameEn: 'Baan', ...place },
      { slug: 'other', nameTh: 'อื่น', nameEn: 'Other', ...place },
    ])
    .returning()
  houseId = added[0]!.id
  const classes = await db
    .insert(workshops)
    .values(
      added.map(({ id, slug }) => ({
        houseId: id,
        slug,
        craft: 'cooking' as const,
        titleTh: 'ขนม',
        titleEn: 'Kanom',
        imagePath: '/x.jpg',
        imageAltTh: 'ภาพ',
        imageAltEn: 'Photo',
        priceSatang: PRICE,
        durationMinutes: 180,
        groupSize: 8,
      })),
    )
    .returning()
  workshopIds = classes.map(({ id }) => id)
})

afterAll(async () => {
  await clear()
  await closeDb()
})

test('adds up the classes of a month, and takes 15% off', async () => {
  const first = await addRound('2027-02-02T03:00:00Z')
  const second = await addRound('2027-02-06T03:00:00Z')
  await book(first)
  await book(first, { people: 1 })
  await book(second)

  expect(await income()).toMatchObject({
    people: 5,
    earnedSatang: 5 * PRICE,
    feeSatang: 48_750,
    ownSatang: 276_250,
    classes: [
      { id: second, title: 'Kanom', people: 2, earnedSatang: 130_000 },
      { id: first, people: 3, earnedSatang: 195_000 },
    ],
  })
})

test('keeps the fee that was agreed when each seat was booked', async () => {
  const round = await addRound('2027-02-02T03:00:00Z')
  await book(round, { people: 1 })
  await book(round, { people: 1, feeBasisPoints: 1000 })
  expect((await income()).feeSatang).toBe(9_750 + 6_500)
})

test('counts what late cancellations left, and nothing else that was given back', async () => {
  const round = await addRound('2027-02-02T03:00:00Z')
  await book(round, { status: 'cancelled', refundSatang: 65_000 })
  await book(round, { status: 'cancelled', refundSatang: 130_000 })
  await book(round, { status: 'released' })
  await book(round, { status: 'held' })
  expect(await income()).toMatchObject({
    people: 0,
    earnedSatang: 65_000,
    classes: [{ hasLateCancellation: true }],
  })
})

test('leaves out classes that are not over, were cancelled, or belong to another house', async () => {
  await book(await addRound('2027-02-10T03:00:00Z'))
  await book(await addRound('2027-02-02T03:00:00Z', { cancelledAt: NOW }))
  await book(await addRound('2027-02-03T03:00:00Z', { workshopId: workshopIds[1] }))
  expect(await income()).toMatchObject({ classes: [], earnedSatang: 0, previousMonth: null })

  // The teacher finished it early.
  await db.update(workshopRounds).set({ finishedAt: NOW })
  expect((await income()).classes).toHaveLength(1)
})

test('months follow the calendar in Thailand, from the first class until now', async () => {
  // Still December in London.
  await book(await addRound('2026-12-31T17:30:00Z'))
  await book(await addRound('2027-02-01T03:00:00Z'))

  expect(await income()).toMatchObject({ previousMonth: '2027-01', nextMonth: null, people: 2 })
  expect(await income('2027-01')).toMatchObject({
    monthStart: new Date('2026-12-31T17:00:00Z'),
    previousMonth: null,
    nextMonth: '2027-02',
    people: 2,
  })
  // Months without classes to show lead to this one.
  for (const month of ['2026-12', '2027-03', '0000-01']) {
    expect((await income(month)).previousMonth).toBe('2027-01')
  }
})

test('the largest class still adds up', async () => {
  await book(await addRound('2027-02-02T03:00:00Z'), { people: 50, priceSatang: 10_000_000 })
  expect((await income()).feeSatang).toBe(75_000_000)
})
