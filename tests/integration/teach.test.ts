import { eq } from 'drizzle-orm'
import { afterAll, beforeEach, describe, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import {
  bookingGuests,
  bookings,
  houses,
  reviews,
  user,
  workshopRounds,
  workshops,
} from '@/db/schema'
import { getHouseReviews, getReviewSummary } from '@/features/reviews/queries'
import { getReviewable, writeReview } from '@/features/reviews/write-review'
import { checkIn } from '@/features/teach/check-in'
import { findTeacher, setHouseOwner } from '@/features/teach/owner'
import { getAttendance, getOwnHouse, getTeachingRounds } from '@/features/teach/queries'
import { getTickets } from '@/features/tickets/queries'
import { acceptTransfer, createTransfer } from '@/features/tickets/transfer'

const HOUR = 3_600_000
const START = new Date('2027-01-09T03:00:00Z')
const END = new Date(START.getTime() + 3 * HOUR)
const after = (date: Date, hours: number) => new Date(date.getTime() + hours * HOUR)
const DURING = after(START, 1)
const LATER = after(END, 1)
const WEEK = 7 * 24

let houseId: string
let roundId: string
let bookingId: string

async function clear() {
  await db.delete(bookings)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

async function addBooking(userId: string, change: Partial<typeof bookings.$inferInsert> = {}) {
  const [booking] = await db
    .insert(bookings)
    .values({
      userId,
      roundId,
      status: 'confirmed',
      people: 1,
      priceSatang: 65_000,
      heldUntil: START,
      ...change,
    })
    .returning()
  return booking!.id
}

beforeEach(async () => {
  await clear()
  await db.insert(user).values(
    ['teacher', 'other-teacher', 'fah', 'nok'].map((id) => ({
      id,
      name: id,
      lastName: 'Jaidee',
      email: `${id}@example.com`,
      phone: '0812345678',
      termsAcceptedAt: START,
    })),
  )
  const place = { districtTh: 'เมือง', districtEn: 'Mueang', provinceTh: 'เลย', provinceEn: 'Loei' }
  const [house] = await db
    .insert(houses)
    .values([
      { slug: 'baan', nameTh: 'บ้าน', nameEn: 'Baan', ownerId: 'teacher', ...place },
      { slug: 'other', nameTh: 'อื่น', nameEn: 'Other', ownerId: 'other-teacher', ...place },
    ])
    .returning()
  houseId = house!.id
  const [workshop] = await db
    .insert(workshops)
    .values({
      houseId,
      slug: 'kanom',
      craft: 'cooking',
      titleTh: 'ขนม',
      titleEn: 'Kanom',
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
    .values({ workshopId: workshop!.id, startsAt: START, endsAt: END, capacity: 8 })
    .returning()
  roundId = round!.id
  bookingId = await addBooking('fah', { people: 2, noteToTeacher: 'No nuts' })
  await db.insert(bookingGuests).values({ bookingId, position: 2, name: 'Ton', phone: null })
})

afterAll(async () => {
  await clear()
  await closeDb()
})

const mark = (change: Partial<Parameters<typeof checkIn>[0]> = {}) =>
  checkIn({ bookingId, position: 1, isPresent: true, teacherId: 'teacher', now: DURING, ...change })

const list = (userId = 'teacher', now = DURING) =>
  getAttendance({ roundId, userId, locale: 'en', now })

describe('checking in', () => {
  test('the teacher marks each person, and can undo it', async () => {
    expect(await mark()).toBe(true)
    expect(await mark({ position: 2 })).toBe(true)
    expect(await list()).toMatchObject({
      title: 'Kanom',
      isOpen: true,
      bookings: [
        {
          fullName: 'fah Jaidee',
          phone: '0812345678',
          note: 'No nuts',
          isPresent: true,
          guests: [{ name: 'Ton', isPresent: true }],
        },
      ],
    })

    expect(await mark({ isPresent: false })).toBe(true)
    expect(await list()).toMatchObject({ bookings: [{ isPresent: false }] })
  })

  test('nobody else can see the list or mark people', async () => {
    for (const stranger of ['other-teacher', 'fah']) {
      expect(await list(stranger)).toBeNull()
      expect(await mark({ teacherId: stranger })).toBe(false)
      expect(await mark({ teacherId: stranger, position: 2 })).toBe(false)
    }
    expect(await list()).toMatchObject({
      bookings: [{ isPresent: false, guests: [{ isPresent: false }] }],
    })
  })

  test('opens 2 hours before the class and closes a week after it', async () => {
    expect(await mark({ now: after(START, -2.1) })).toBe(false)
    expect(await list('teacher', after(START, -2.1))).toMatchObject({ isOpen: false })
    expect(await mark({ now: after(START, -1.9) })).toBe(true)

    expect(await mark({ now: after(END, WEEK - 1) })).toBe(true)
    expect(await mark({ now: after(END, WEEK + 1) })).toBe(false)
    expect(await list('teacher', after(END, WEEK + 1))).toBeNull()
  })

  test('leaves out bookings that are not paid or were cancelled, and unknown guests', async () => {
    const cancelled = await addBooking('nok', { status: 'cancelled' })
    await addBooking('nok', { status: 'held' })

    expect((await list())?.bookings).toHaveLength(1)
    expect(await mark({ bookingId: cancelled })).toBe(false)
    expect(await mark({ position: 3 })).toBe(false)
  })

  test('a ticket sent to a friend starts without a check-in', async () => {
    const now = after(START, -1)
    await mark({ now })
    await mark({ position: 2, now })
    const token = await createTransfer({ bookingId, userId: 'fah', now })
    await acceptTransfer({ token: token!, userId: 'nok', now })

    expect(await list()).toMatchObject({
      bookings: [{ name: 'nok', isPresent: false, guests: [{ isPresent: false }] }],
    })
  })
})

test('the teacher sees recent classes with people and all coming ones', async () => {
  expect(await getOwnHouse('teacher', 'th')).toMatchObject({ id: houseId, name: 'บ้าน' })
  expect(await getOwnHouse('fah', 'th')).toBeNull()
  expect(await getTeachingRounds(houseId, 'en', after(START, -24))).toMatchObject([
    { id: roundId, title: 'Kanom', people: 2, capacity: 8 },
  ])
  expect(await getTeachingRounds(houseId, 'en', LATER)).toHaveLength(1)

  await db.delete(bookings)
  expect(await getTeachingRounds(houseId, 'en', DURING)).toMatchObject([{ people: 0 }])
  expect(await getTeachingRounds(houseId, 'en', LATER)).toEqual([])
})

test('a house gets a teacher by email, one house for each person', async () => {
  expect(await findTeacher('fah@example.com')).toMatchObject({ name: 'fah', houseSlug: null })
  await setHouseOwner('baan', ' Fah@Example.com ')
  expect(await getOwnHouse('fah', 'en')).toMatchObject({ name: 'Baan' })
  expect(await getOwnHouse('teacher', 'en')).toBeNull()

  await expect(setHouseOwner('other', 'fah@example.com')).rejects.toThrow('already teaches')
  await expect(setHouseOwner('baan', 'nobody@example.com')).rejects.toThrow('No account')
  await expect(setHouseOwner('nope', 'nok@example.com')).rejects.toThrow('no house')
})

describe('reviews', () => {
  const REVIEW = { rating: 4, tags: ['patient' as const], body: 'Lovely' }
  const write = (change: Partial<Parameters<typeof writeReview>[0]> = {}) =>
    writeReview({ bookingId, userId: 'fah', now: LATER, ...REVIEW, ...change })

  test('needs a check-in, a finished class and the person who booked', async () => {
    expect(await write()).toBe('closed')
    await mark({ position: 2 })
    expect(await write()).toBe('closed')

    await mark()
    expect(await write({ now: DURING })).toBe('closed')
    expect(await write({ userId: 'nok' })).toBe('closed')
    expect((await getTickets('fah', 'en', LATER)).past).toMatchObject([{ canReview: true }])
    expect(await write()).toBe('saved')
    expect((await getTickets('fah', 'en', LATER)).past).toMatchObject([{ canReview: false }])
  })

  test('counts once, even with two presses at the same time', async () => {
    await mark()

    expect((await Promise.all([write(), write()])).toSorted()).toEqual(['closed', 'saved'])
    expect(await db.select().from(reviews)).toHaveLength(1)
  })

  test('teachers can’t review their own house', async () => {
    const own = await addBooking('teacher', { checkedInAt: DURING })

    expect(await write({ bookingId: own, userId: 'teacher' })).toBe('closed')
    expect((await getTickets('teacher', 'en', LATER)).past).toMatchObject([{ canReview: false }])
    expect(await getReviewable({ bookingId: own, userId: 'teacher', now: LATER }, 'en')).toBeNull()
  })

  test('stays when the teacher undoes the check-in', async () => {
    await mark()
    await write({ rating: 1 })
    await mark({ isPresent: false, now: LATER })

    expect(await getReviewSummary(houseId)).toMatchObject({ count: 1, average: 1 })
  })

  test('adds up for the house, with only a first name', async () => {
    await mark()
    await write()
    const second = await addBooking('nok', { checkedInAt: DURING })
    await write({
      bookingId: second,
      userId: 'nok',
      rating: 5,
      tags: ['patient', 'solo'],
      body: '',
    })

    const page = await getHouseReviews('baan', 'en')
    expect(page).toMatchObject({
      name: 'Baan',
      summary: {
        count: 2,
        average: 4.5,
        tags: [
          { tag: 'patient', count: 2 },
          { tag: 'solo', count: 1 },
        ],
      },
      reviews: [
        { name: 'nok', people: 1 },
        { name: 'fah', body: 'Lovely', people: 2 },
      ],
    })
    expect(page?.summary.ratings.map(({ count }) => count)).toEqual([1, 1, 0, 0, 0])
    expect(JSON.stringify(page)).not.toMatch(/Jaidee|@example|0812345678/)
    expect(await getHouseReviews('other', 'en')).toMatchObject({ summary: { count: 0 } })
    expect(await getHouseReviews('nope', 'en')).toBeNull()
  })

  test('the database refuses a rating outside 1 to 5', async () => {
    await expect(db.insert(reviews).values({ bookingId, rating: 6 })).rejects.toThrow()
    expect(await db.select().from(reviews).where(eq(reviews.bookingId, bookingId))).toEqual([])
  })
})
