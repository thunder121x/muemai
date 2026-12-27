import { afterAll, beforeEach, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import { bookings, houses, user, workshopRounds, workshops } from '@/db/schema'
import type { Filters } from '@/features/search/filters'
import { getProvinces, getWaysOut, searchWorkshops } from '@/features/search/queries'

// A Thursday, 10:00 in Bangkok.
const NOW = new Date('2027-01-07T03:00:00Z')
const SATURDAY = '2027-01-09T03:00:00Z'
const WEDNESDAY = '2027-01-13T03:00:00Z'
const NEXT_SATURDAY = '2027-01-16T03:00:00Z'

type Workshop = Partial<typeof workshops.$inferInsert> & { slug: string; starts: string[] }

async function addHouse(name: string, province: [string, string], teachesInEnglish = false) {
  const [house] = await db
    .insert(houses)
    .values({
      slug: name,
      nameTh: name,
      nameEn: name,
      districtTh: 'เมือง',
      districtEn: 'Mueang',
      provinceTh: province[0],
      provinceEn: province[1],
      teachesInEnglish,
    })
    .returning()
  return house!.id
}

async function addWorkshop(houseId: string, { starts, ...change }: Workshop) {
  const [workshop] = await db
    .insert(workshops)
    .values({
      houseId,
      craft: 'cooking',
      titleTh: `ไทย ${change.slug}`,
      titleEn: `English ${change.slug}`,
      imagePath: '/x.jpg',
      imageAltTh: 'ภาพ',
      imageAltEn: 'Photo',
      priceSatang: 65_000,
      durationMinutes: 180,
      groupSize: 8,
      ...change,
    })
    .returning()
  return db
    .insert(workshopRounds)
    .values(
      starts.map((start) => ({
        workshopId: workshop!.id,
        startsAt: new Date(start),
        endsAt: new Date(new Date(start).getTime() + 3_600_000),
        capacity: 2,
      })),
    )
    .returning()
}

const find = async (filters: Filters = {}) =>
  (await searchWorkshops(filters, 'en', { now: NOW })).map(({ slug }) => slug)

async function clear() {
  await db.delete(bookings)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

beforeEach(async () => {
  await clear()
  const bangkok = await addHouse('one', ['กรุงเทพฯ', 'Bangkok'], true)
  const loei = await addHouse('two', ['เลย', 'Loei'])
  await addHouse('empty', ['ตาก', 'Tak'])
  await addWorkshop(loei, {
    slug: 'weave',
    craft: 'weaving',
    priceSatang: 150_000,
    starts: [WEDNESDAY],
  })
  await addWorkshop(bangkok, {
    slug: 'cook',
    isBeginnerFriendly: true,
    priceSatang: 100_000,
    starts: [NEXT_SATURDAY, SATURDAY],
  })
})

afterAll(async () => {
  await clear()
  await closeDb()
})

test('without filters, lists each workshop once with its next round, soonest first', async () => {
  expect(await searchWorkshops({}, 'th', { now: NOW })).toMatchObject([
    { slug: 'cook', title: 'ไทย cook', province: 'กรุงเทพฯ', startsAt: new Date(SATURDAY) },
    { slug: 'weave', startsAt: new Date(WEDNESDAY) },
  ])
})

test.each([
  [{ craft: 'weaving' as const }, ['weave']],
  [{ province: 'Bangkok' }, ['cook']],
  [{ province: 'Nowhere' }, []],
  [{ beginner: true }, ['cook']],
  [{ budget: true }, ['cook']],
  [{ english: true }, ['cook']],
  [{ weekends: true }, ['cook']],
  [{ when: 'weekend' as const }, ['cook']],
  [{ when: 'week' as const }, ['cook', 'weave']],
  [{ craft: 'weaving' as const, weekends: true }, []],
])('with %j finds %j', async (filters, slugs) => {
  expect(await find(filters)).toEqual(slugs)
})

test('counts weekend days in Bangkok, not in London', async () => {
  const house = await addHouse('three', ['น่าน', 'Nan'])
  // Saturday 01:00 and Monday 01:00 in Bangkok. In London, Friday and Sunday.
  await addWorkshop(house, { slug: 'early-saturday', starts: ['2027-01-08T18:00:00Z'] })
  await addWorkshop(house, { slug: 'early-monday', starts: ['2027-01-10T18:00:00Z'] })

  expect(await find({ weekends: true })).toEqual(['early-saturday', 'cook'])
  expect(await find({ when: 'weekend' })).toEqual(['early-saturday', 'cook'])
})

test('skips full rounds and classes that closed, and offers the next one', async () => {
  const house = await addHouse('four', ['แพร่', 'Phrae'])
  const [first, second] = await addWorkshop(house, {
    slug: 'busy',
    craft: 'pottery',
    starts: [SATURDAY, NEXT_SATURDAY],
  })
  await addWorkshop(house, { slug: 'soon', craft: 'pottery', starts: ['2027-01-07T04:00:00Z'] })
  await db.insert(user).values({
    id: 'user-1',
    name: 'Fah',
    lastName: 'Jaidee',
    email: 'fah@example.com',
    phone: '0812345678',
    termsAcceptedAt: NOW,
  })
  const fill = (roundId: string) =>
    db.insert(bookings).values({
      userId: 'user-1',
      roundId,
      status: 'confirmed',
      people: 2,
      priceSatang: 65_000,
      heldUntil: NOW,
    })

  await fill(first!.id)
  expect(await searchWorkshops({ craft: 'pottery' }, 'en', { now: NOW })).toMatchObject([
    { slug: 'busy', roundId: second!.id },
  ])

  await fill(second!.id)
  expect(await find({ craft: 'pottery' })).toEqual([])
})

test('still shows a class when the last seats are held by the person searching', async () => {
  const house = await addHouse('five', ['พะเยา', 'Phayao'])
  const [round] = await addWorkshop(house, { slug: 'mine', craft: 'pottery', starts: [SATURDAY] })
  await db.insert(user).values({
    id: 'user-1',
    name: 'Fah',
    lastName: 'Jaidee',
    email: 'fah@example.com',
    phone: '0812345678',
    termsAcceptedAt: NOW,
  })
  await db.insert(bookings).values({
    userId: 'user-1',
    roundId: round!.id,
    status: 'held',
    people: 2,
    priceSatang: 65_000,
    heldUntil: new Date(NOW.getTime() + 600_000),
  })
  const search = (userId?: string) =>
    searchWorkshops({ craft: 'pottery' }, 'en', { now: NOW, userId })

  expect(await search()).toEqual([])
  expect(await search('user-1')).toMatchObject([{ slug: 'mine' }])
})

test('suggests only wider searches that find something', async () => {
  const ways = (filters: Filters) => getWaysOut(filters, 'en', { now: NOW })

  expect(await ways({ craft: 'weaving', when: 'weekend' })).toEqual({
    anyDay: { craft: 'weaving' },
  })
  expect(await ways({ craft: 'weaving', province: 'Bangkok', when: 'week' })).toEqual({
    anyProvince: { craft: 'weaving', when: 'week' },
  })
  expect(await ways({ craft: 'muaythai', province: 'Loei', weekends: true })).toEqual({})
})

test('offers only provinces that have a workshop, by name', async () => {
  expect(await getProvinces('th')).toEqual([
    { value: 'Bangkok', name: 'กรุงเทพฯ' },
    { value: 'Loei', name: 'เลย' },
  ])
})
