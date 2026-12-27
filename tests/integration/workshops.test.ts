import { afterAll, beforeEach, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import { houses, workshopRounds, workshops } from '@/db/schema'
import { getUpcomingBeginnerWorkshops, getWorkshop } from '@/features/workshops/queries'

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
      durationMinutes: 180,
      groupSize: 8,
      descriptionTh: `เกี่ยวกับ ${slug}`,
      descriptionEn: `About ${slug}`,
      includedTh: ['ผ้ากันเปื้อน', 'ขนม'],
      includedEn: ['Apron', 'Snack'],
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

test('opens one workshop with its house and coming rounds, soonest first', async () => {
  await addWorkshop(houseId, 'kanom', [
    '2027-01-16T03:00:00Z',
    '2026-12-20T03:00:00Z',
    '2027-01-09T03:00:00Z',
  ])

  const workshop = await getWorkshop('kanom', 'en', { now: NOW })

  expect(workshop).toMatchObject({
    title: 'English kanom',
    description: 'About kanom',
    included: ['Apron', 'Snack'],
    house: { slug: 'baan', name: 'Baan', province: 'Chiang Mai' },
  })
  expect(workshop?.rounds.map(({ startsAt }) => startsAt.toISOString())).toEqual([
    '2027-01-09T03:00:00.000Z',
    '2027-01-16T03:00:00.000Z',
  ])
})

test('limits how many rounds are offered', async () => {
  await addWorkshop(houseId, 'kanom', ['2027-01-09T03:00:00Z', '2027-01-16T03:00:00Z'])

  const workshop = await getWorkshop('kanom', 'th', { now: NOW, roundLimit: 1 })

  expect(workshop?.rounds).toHaveLength(1)
})

test('also lists the round a link points to, but only one of this workshop', async () => {
  await addWorkshop(houseId, 'kanom', ['2027-01-09T03:00:00Z', '2027-01-16T03:00:00Z'])
  await addWorkshop(houseId, 'other', ['2027-01-23T03:00:00Z'])
  const [other] = (await getWorkshop('other', 'th', { now: NOW }))!.rounds
  const [first, second] = (await getWorkshop('kanom', 'th', { now: NOW }))!.rounds
  const open = async (roundId: string) =>
    (await getWorkshop('kanom', 'th', { now: NOW, roundLimit: 1, roundId }))!.rounds

  expect(await open(first!.id)).toEqual([first])
  expect(await open(second!.id)).toEqual([first, second])
  expect(await open(other!.id)).toEqual([first])
})

test('still opens a workshop without coming rounds, but not one that does not exist', async () => {
  await addWorkshop(houseId, 'resting', [])

  expect(await getWorkshop('resting', 'th', { now: NOW })).toMatchObject({ rounds: [] })
  expect(await getWorkshop('nope', 'th', { now: NOW })).toBeNull()
})
