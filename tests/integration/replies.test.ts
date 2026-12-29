import { eq } from 'drizzle-orm'
import { afterAll, beforeEach, describe, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import {
  bookings,
  houses,
  photos,
  reviewPhotos,
  reviews,
  user,
  workshopRounds,
  workshops,
} from '@/db/schema'
import { getPhotoPath } from '@/features/photos/photo-path'
import { countWaitingReviews, getHouseReviews, getWaitingReviews } from '@/features/reviews/queries'
import { replyToReview } from '@/features/reviews/reply'
import { writeReview } from '@/features/reviews/write-review'
import { getAttendance } from '@/features/teach/queries'
import { saveNote } from '@/features/tickets/save-note'
import { acceptTransfer, createTransfer } from '@/features/tickets/transfer'

const HOUR = 3_600_000
const START = new Date('2027-01-09T03:00:00Z')
const END = new Date(START.getTime() + 3 * HOUR)
const BEFORE = new Date(START.getTime() - 24 * HOUR)
const LATER = new Date(END.getTime() + HOUR)

let houseId: string
let bookingId: string
let roundId: string

async function clear() {
  await db.delete(bookings)
  await db.delete(photos)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

async function addPhotoOf(userId: string) {
  const [photo] = await db.insert(photos).values({ userId }).returning()
  return getPhotoPath(photo!.id)
}

const write = (change: Partial<Parameters<typeof writeReview>[0]> = {}) =>
  writeReview({
    bookingId,
    userId: 'fah',
    rating: 4,
    tags: [],
    body: 'Lovely',
    photos: [],
    now: LATER,
    ...change,
  })

beforeEach(async () => {
  await clear()
  await db.insert(user).values(
    ['teacher', 'other', 'fah', 'nok'].map((id) => ({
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
      { slug: 'other', nameTh: 'อื่น', nameEn: 'Other', ownerId: 'other', ...place },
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
    .values({
      workshopId: workshop!.id,
      startsAt: START,
      endsAt: END,
      finishedAt: END,
      capacity: 8,
    })
    .returning()
  roundId = round!.id
  const [booking] = await db
    .insert(bookings)
    .values({
      userId: 'fah',
      roundId,
      status: 'confirmed',
      people: 1,
      priceSatang: 65_000,
      heldUntil: START,
      checkedInAt: START,
    })
    .returning()
  bookingId = booking!.id
})

afterAll(async () => {
  await clear()
  await closeDb()
})

describe('replies', () => {
  const reply = async (change: Partial<Parameters<typeof replyToReview>[0]> = {}) => {
    const [review] = await db.select().from(reviews)
    return replyToReview({ reviewId: review!.id, userId: 'teacher', body: 'Thank you', ...change })
  }

  test('the teacher answers once, and everyone can read it', async () => {
    await write()
    expect(await getWaitingReviews(houseId)).toMatchObject({
      total: 1,
      reviews: [{ name: 'fah', reply: null }],
    })
    expect((await Promise.all([reply(), reply()])).toSorted()).toEqual(['closed', 'saved'])
    expect(await reply({ body: 'Changed' })).toBe('closed')
    expect(await countWaitingReviews(houseId)).toBe(0)
    expect((await getHouseReviews('baan', 'en'))?.reviews).toMatchObject([{ reply: 'Thank you' }])
  })

  test('nobody else can answer', async () => {
    await write()
    expect(await reply({ userId: 'other' })).toBe('closed')
    expect(await reply({ userId: 'fah' })).toBe('closed')
    expect(await countWaitingReviews(houseId)).toBe(1)
  })
})

describe('review photos', () => {
  test('are shown with the review, in the order they were added', async () => {
    const [first, second] = [await addPhotoOf('fah'), await addPhotoOf('fah')]
    const added = [
      { path: second, alt: 'My cup' },
      { path: first, alt: 'My bowl' },
    ]
    expect(await write({ photos: added })).toBe('saved')
    expect((await getHouseReviews('baan', 'en'))?.reviews).toMatchObject([{ photos: added }])
  })

  test('have to be photos this person added, and then nothing is saved', async () => {
    const own = { path: await addPhotoOf('fah'), alt: 'Cup' }
    for (const path of [await addPhotoOf('nok'), 'https://example.com/a.webp', '/brand/logo.png']) {
      expect(await write({ photos: [own, { path, alt: 'x' }] })).toBe('closed')
    }
    expect(await db.select().from(reviews)).toEqual([])
    expect(await db.select().from(reviewPhotos)).toEqual([])
  })
})

describe('a note for the teacher', () => {
  const save = (change: Partial<Parameters<typeof saveNote>[0]> = {}) =>
    saveNote({ bookingId, userId: 'nok', note: 'No milk', now: BEFORE, ...change })
  const getNote = async () =>
    (await getAttendance({ roundId, userId: 'teacher', locale: 'en', now: BEFORE }))?.bookings[0]
      ?.note

  test('a friend who got the ticket can say what the teacher should know', async () => {
    expect(await save()).toBe('closed')
    const token = (await createTransfer({ bookingId, userId: 'fah', now: BEFORE }))!
    await acceptTransfer({ token, userId: 'nok', now: BEFORE })

    expect(await save()).toBe('saved')
    expect(await getNote()).toBe('No milk')
    expect(await save({ userId: 'fah', note: 'Mine' })).toBe('closed')
    expect(await save({ note: '' })).toBe('saved')
    expect(await getNote()).toBeNull()
  })

  test('only for a ticket that still counts, until the class starts', async () => {
    const own = { userId: 'fah' }
    expect(await save({ ...own, now: START })).toBe('closed')
    await db.update(workshopRounds).set({ cancelledAt: BEFORE })
    expect(await save(own)).toBe('closed')
    await db.update(workshopRounds).set({ cancelledAt: null })
    await db.update(bookings).set({ status: 'cancelled' }).where(eq(bookings.id, bookingId))
    expect(await save(own)).toBe('closed')
  })
})
