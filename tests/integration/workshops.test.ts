import { afterAll, beforeEach, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import { houses, workshopRounds, workshops } from '@/db/schema'
import { getUpcomingBeginnerWorkshops } from '@/features/workshops/queries'

const NOW = new Date('2027-01-01T00:00:00Z')

async function addWorkshop(
  houseId: string,
  slug: string,
  starts: string[],
  isBeginnerFriendly = true,
) {
  const [workshop] = await db
    .insert(workshops)
    .values({
      houseId,
      slug,
      isBeginnerFriendly,
      craft: 'cooking',
      titleTh: `ไทย ${slug}`,
      titleEn: `English ${slug}`,
      imagePath: '/x.jpg',
      imageAltTh: 'ภาพ',
      imageAltEn: 'Photo',
      priceSatang: 65_000,
    })
    .returning()

  const rounds = starts.map((start) => ({
    workshopId: workshop!.id,
    startsAt: new Date(start),
    endsAt: new Date(new Date(start).getTime() + 3_600_000),
    capacity: 8,
  }))
  if (rounds.length > 0) await db.insert(workshopRounds).values(rounds)
}

let houseId: string

beforeEach(async () => {
  await db.delete(workshops)
  await db.delete(houses)
  const [house] = await db
    .insert(houses)
    .values({
      slug: 'baan',
      nameTh: 'บ้าน',
      nameEn: 'Baan',
      districtTh: 'เมือง',
      districtEn: 'Mueang',
      provinceTh: 'เชียงใหม่',
      provinceEn: 'Chiang Mai',
    })
    .returning()
  houseId = house!.id
})

afterAll(closeDb)

test('lists each workshop once with its next round, soonest first', async () => {
  await addWorkshop(houseId, 'later', ['2027-01-20T03:00:00Z'])
  await addWorkshop(houseId, 'sooner', [
    '2026-12-20T03:00:00Z',
    '2027-01-09T03:00:00Z',
    '2027-01-16T03:00:00Z',
  ])

  const result = await getUpcomingBeginnerWorkshops('th', { now: NOW })

  expect(result.map(({ slug, startsAt }) => [slug, startsAt])).toEqual([
    ['sooner', new Date('2027-01-09T03:00:00Z')],
    ['later', new Date('2027-01-20T03:00:00Z')],
  ])
})

test('leaves out past, unscheduled and advanced workshops', async () => {
  await addWorkshop(houseId, 'past', ['2026-12-20T03:00:00Z'])
  await addWorkshop(houseId, 'unscheduled', [])
  await addWorkshop(houseId, 'advanced', ['2027-01-09T03:00:00Z'], false)

  expect(await getUpcomingBeginnerWorkshops('th', { now: NOW })).toEqual([])
})

test('returns text in the requested language and respects the limit', async () => {
  await addWorkshop(houseId, 'a', ['2027-01-09T03:00:00Z'])
  await addWorkshop(houseId, 'b', ['2027-01-10T03:00:00Z'])

  const thai = await getUpcomingBeginnerWorkshops('th', { now: NOW, limit: 1 })
  const english = await getUpcomingBeginnerWorkshops('en', { now: NOW, limit: 1 })

  expect(thai).toMatchObject([{ title: 'ไทย a', house: 'บ้าน', province: 'เชียงใหม่' }])
  expect(english).toMatchObject([{ title: 'English a', house: 'Baan', province: 'Chiang Mai' }])
})
