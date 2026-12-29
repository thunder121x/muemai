import { afterAll, beforeEach, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import { bookings, houses, reviews, user, workshopRounds, workshops } from '@/db/schema'
import { getHand, setHandSeen } from '@/features/hand/queries'
import type { Craft } from '@/features/workshops/crafts'

const DAY = 86_400_000
const NOW = new Date('2027-01-20T05:00:00Z')
const inDays = (days: number) => new Date(NOW.getTime() + days * DAY)

let houseId: string

async function clear() {
  await db.delete(bookings)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

/** Without a time, the teacher finished it when it ended, or it is still to come. */
async function addRound(
  craft: Craft,
  days: number,
  finishedAt = days < -0.1 ? inDays(days + 0.1) : null,
) {
  const slug = `${craft}${days}`
  const [workshop] = await db
    .insert(workshops)
    .values({
      houseId,
      slug,
      craft,
      titleTh: `ไทย ${slug}`,
      titleEn: slug,
      imagePath: '/x.jpg',
      imageAltTh: 'ภาพ',
      imageAltEn: 'Photo',
      priceSatang: 65_000,
      durationMinutes: 180,
      groupSize: 8,
    })
    .returning()
  const [round] = await db
    .insert(workshopRounds)
    .values({
      workshopId: workshop!.id,
      startsAt: inDays(days),
      endsAt: inDays(days + 0.1),
      finishedAt,
      capacity: 8,
    })
    .returning()
  return round!.id
}

async function book(
  craft: Craft,
  days: number,
  change: Partial<typeof bookings.$inferInsert> = {},
) {
  const [booking] = await db
    .insert(bookings)
    .values({
      userId: 'fah',
      roundId: await addRound(craft, days),
      status: 'confirmed',
      people: 1,
      priceSatang: 65_000,
      heldUntil: NOW,
      ...change,
    })
    .returning()
  return booking!.id
}
const attend = (craft: Craft, days: number, checkedInAt = inDays(days)) =>
  book(craft, days, { checkedInAt })

const hand = () => getHand('fah', 'en', NOW)
const stained = async () =>
  (await hand()).parts.filter(({ stain }) => stain).map(({ craft }) => craft)
const fresh = async () =>
  (await hand()).parts.filter(({ stain }) => stain?.isNew).map(({ craft }) => craft)

beforeEach(async () => {
  await clear()
  await db.insert(user).values(
    ['teacher', 'fah', 'nok'].map((id) => ({
      id,
      name: id,
      lastName: 'Jaidee',
      email: `${id}@example.com`,
      phone: '0812345678',
      termsAcceptedAt: NOW,
    })),
  )
  const [house] = await db
    .insert(houses)
    .values({
      slug: 'baan',
      nameTh: 'บ้าน',
      nameEn: 'Baan',
      ownerId: 'teacher',
      districtTh: 'เมือง',
      districtEn: 'Mueang',
      provinceTh: 'เลย',
      provinceEn: 'Loei',
    })
    .returning()
  houseId = house!.id
})

afterAll(async () => {
  await clear()
  await closeDb()
})

test('starts clean, with one part for each craft from thumb to palm', async () => {
  const { parts, classes } = await hand()

  expect(parts.map(({ craft }) => craft)).toEqual([
    'pottery',
    'dyeing',
    'cooking',
    'painting',
    'weaving',
    'muaythai',
    'other',
  ])
  expect(parts.every(({ stain, booking }) => !stain && !booking)).toBe(true)
  expect(classes).toEqual([])
})

test('only a finished class this person was seen at leaves a stain', async () => {
  await attend('cooking', -3)
  await book('pottery', -3) // never came
  await attend('dyeing', -0.05) // checked in, still in class
  await book('painting', -3, { checkedInAt: inDays(-3), status: 'cancelled' })
  await book('weaving', -3, { checkedInAt: inDays(-3), userId: 'nok' })

  expect(await stained()).toEqual(['cooking'])
})

test('without the teacher finishing the class, the stain comes a day after it', async () => {
  await attend('cooking', -0.5)
  await attend('pottery', -1.2)
  await db.update(workshopRounds).set({ finishedAt: null })

  const { parts, classes, suggestions } = await hand()
  expect(await stained()).toEqual(['pottery'])
  expect(parts.find(({ craft }) => craft === 'pottery')?.stain?.appearedAt).toEqual(inDays(-0.1))
  // Still on its way, so it is not suggested as something new.
  expect(suggestions.map(({ craft }) => craft)).not.toContain('cooking')
  expect(classes).toMatchObject([
    { craft: 'cooking', isUpcoming: false, canReview: false, hasColor: false },
    { craft: 'pottery', isUpcoming: false, canReview: true, hasColor: true },
  ])
})

test('the first class of a craft is the one that left the stain', async () => {
  await attend('cooking', -3)
  const first = await attend('cooking', -9)

  const cooking = (await hand()).parts.find(({ craft }) => craft === 'cooking')
  expect(cooking?.stain).toMatchObject({
    bookingId: first,
    title: 'cooking-9',
    appearedAt: inDays(-8.9),
  })
})

test('a stain is new until the hand has been seen', async () => {
  await attend('cooking', -3)
  expect(await fresh()).toEqual(['cooking'])

  await setHandSeen('fah', inDays(-1))
  await setHandSeen('fah', inDays(-5)) // an older tab
  expect(await fresh()).toEqual([])
  expect(await stained()).toEqual(['cooking'])

  // The teacher ticked this older class only today.
  await attend('pottery', -4, inDays(-0.5))
  await attend('cooking', -0.5)
  expect(await fresh()).toEqual(['pottery'])
})

test('lists classes to come first, then the ones this person went to', async () => {
  await attend('cooking', -9)
  await attend('dyeing', -2)
  await book('weaving', -5) // not checked in
  await book('pottery', 9)
  const soon = await book('painting', 2)

  const { classes, parts } = await hand()
  expect(classes.map(({ title, isUpcoming }) => [title, isUpcoming])).toEqual([
    ['painting2', true],
    ['pottery9', true],
    ['dyeing-2', false],
    ['cooking-9', false],
  ])
  expect(parts.find(({ craft }) => craft === 'painting')?.booking?.id).toBe(soon)
})

test('asks for a review only once', async () => {
  const id = await attend('cooking', -3)
  expect((await hand()).classes[0]?.canReview).toBe(true)

  await db.insert(reviews).values({ bookingId: id, rating: 5, body: '' })
  expect((await hand()).classes[0]?.canReview).toBe(false)
})

test('suggests crafts not tried or booked yet, the soonest class first', async () => {
  await attend('cooking', -3)
  await book('pottery', 4)
  await addRound('weaving', 3)
  await addRound('painting', 6)

  const { suggestions } = await hand()
  expect(suggestions.map(({ craft }) => craft)).toEqual([
    'weaving',
    'painting',
    'dyeing',
    'muaythai',
    'other',
  ])
  expect(suggestions[0]?.nextAt).toEqual(inDays(3))
  expect(suggestions[3]?.nextAt).toBeNull()
})

test('knows about every booked craft and a new review, however many classes there are', async () => {
  await attend('dyeing', -30)
  for (const days of [1, 2, 3, 4, 5]) await book('cooking', days)
  const later = await book('pottery', 9)
  for (const days of [-1, -2, -3, -4, -5, -6, -7, -8, -9]) await attend('weaving', days)

  const { parts, classes } = await hand()
  const part = (craft: Craft) => parts.find((item) => item.craft === craft)
  expect(part('pottery')?.booking?.id).toBe(later)
  expect(part('dyeing')?.stain).toMatchObject({ canReview: true })
  expect(classes.filter(({ isUpcoming }) => isUpcoming)).toHaveLength(4)
  expect(classes.filter(({ isUpcoming }) => !isUpcoming)).toHaveLength(8)
})

test('a class that just ended is not suggested again while the teacher can check people in', async () => {
  await book('cooking', -1)
  await book('pottery', -9)

  const crafts = (await hand()).suggestions.map(({ craft }) => craft)
  expect(crafts).not.toContain('cooking')
  expect(crafts).toContain('pottery')
})
