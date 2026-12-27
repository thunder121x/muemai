import { afterAll, beforeEach, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import { houses, workshopRounds, workshops } from '@/db/schema'
import { getHouse } from '@/features/houses/queries'

const NOW = new Date('2027-01-07T03:00:00Z')
const SATURDAY = '2027-01-09T03:00:00Z'
const LAST_WEEK = '2027-01-02T03:00:00Z'

async function addHouse(slug: string) {
  const [house] = await db
    .insert(houses)
    .values({
      slug,
      nameTh: `บ้าน ${slug}`,
      nameEn: `Baan ${slug}`,
      districtTh: 'เมือง',
      districtEn: 'Mueang',
      provinceTh: 'เลย',
      provinceEn: 'Loei',
      storyTh: 'เรื่อง',
      storyEn: 'Story',
    })
    .returning()
  return house!.id
}

type Class = { start: string; capacity: number; isSoloFriendly: boolean }

async function addClass(houseId: string, slug: string, { start, capacity, isSoloFriendly }: Class) {
  const [workshop] = await db
    .insert(workshops)
    .values({
      houseId,
      slug,
      isSoloFriendly,
      craft: 'cooking',
      titleTh: slug,
      titleEn: slug,
      imagePath: '/x.jpg',
      imageAltTh: 'ภาพ',
      imageAltEn: 'Photo',
      priceSatang: 65_000,
      durationMinutes: 180,
      groupSize: 8,
    })
    .returning()
  const startsAt = new Date(start)
  const endsAt = new Date(startsAt.getTime() + 3_600_000)
  await db.insert(workshopRounds).values({ workshopId: workshop!.id, startsAt, endsAt, capacity })
}

async function clear() {
  await db.delete(workshops)
  await db.delete(houses)
}

beforeEach(clear)
afterAll(async () => {
  await clear()
  await closeDb()
})

test('shows a house with only its own coming classes', async () => {
  const house = await addHouse('one')
  await addClass(house, 'mine', { start: SATURDAY, capacity: 6, isSoloFriendly: true })
  await addClass(house, 'over', { start: LAST_WEEK, capacity: 20, isSoloFriendly: false })
  await addClass(await addHouse('two'), 'theirs', {
    start: SATURDAY,
    capacity: 9,
    isSoloFriendly: true,
  })

  expect(await getHouse('one', 'en', { now: NOW })).toMatchObject({
    name: 'Baan one',
    story: 'Story',
    groupSize: 6,
    isSoloFriendly: true,
    classes: [{ slug: 'mine' }],
  })
  expect(await getHouse('one', 'th', { now: NOW })).toMatchObject({ story: 'เรื่อง' })
})

test('says people can come alone only when every class allows it', async () => {
  const house = await addHouse('one')
  await addClass(house, 'yes', { start: SATURDAY, capacity: 6, isSoloFriendly: true })
  await addClass(house, 'no', { start: SATURDAY, capacity: 6, isSoloFriendly: false })

  expect(await getHouse('one', 'th', { now: NOW })).toMatchObject({ isSoloFriendly: false })
})

test('still opens a house without classes, but not one that does not exist', async () => {
  await addHouse('one')

  expect(await getHouse('one', 'th', { now: NOW })).toMatchObject({
    groupSize: null,
    isSoloFriendly: false,
    classes: [],
  })
  expect(await getHouse('nope', 'th', { now: NOW })).toBeNull()
})
