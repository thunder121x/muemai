import { eq } from 'drizzle-orm'
import { afterAll, beforeEach, describe, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import { bookingGuests, bookings, houses, user, workshopRounds, workshops } from '@/db/schema'
import { saveGuests } from '@/features/booking/guests'
import { holdSeats } from '@/features/booking/hold'
import { getBooking } from '@/features/booking/queries'
import { getWorkshop } from '@/features/workshops/queries'

const NOW = new Date('2027-01-01T03:00:00Z')
const AFTER_EXPIRY = new Date('2027-01-01T03:15:00Z')
const CAPACITY = 8

let saturday: string
let sunday: string

const hold = (userId: string, people: number, { roundId = saturday, now = NOW } = {}) =>
  holdSeats({ userId, roundId, people, now })

async function holdId(...args: Parameters<typeof hold>) {
  const result = await hold(...args)
  if (result.status !== 'held') throw new Error(`Expected a hold, got ${result.status}`)
  return result.bookingId
}

async function clear() {
  await db.delete(bookings)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

beforeEach(async () => {
  await clear()
  await db.insert(user).values(
    Array.from({ length: 12 }, (_, index) => ({
      id: `user-${index}`,
      name: `Name ${index}`,
      lastName: 'Jaidee',
      email: `user-${index}@example.com`,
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
      districtTh: 'เมือง',
      districtEn: 'Mueang',
      provinceTh: 'เชียงใหม่',
      provinceEn: 'Chiang Mai',
    })
    .returning()
  const [workshop] = await db
    .insert(workshops)
    .values({
      houseId: house!.id,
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
  const rounds = await db
    .insert(workshopRounds)
    .values(
      ['2027-01-09T03:00:00Z', '2027-01-10T03:00:00Z'].map((start) => ({
        workshopId: workshop!.id,
        startsAt: new Date(start),
        endsAt: new Date(new Date(start).getTime() + 3_600_000),
        capacity: CAPACITY,
      })),
    )
    .returning()
  saturday = rounds[0]!.id
  sunday = rounds[1]!.id
})

afterAll(async () => {
  await clear()
  await closeDb()
})

describe('holding seats', () => {
  test('never gives out more seats than there are, however many people press at once', async () => {
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, index) => hold(`user-${index}`, 1)),
    )

    expect(results.filter(({ status }) => status === 'held')).toHaveLength(CAPACITY)
    expect(results.filter(({ status }) => status === 'full')).toHaveLength(12 - CAPACITY)
    expect(await db.$count(bookings)).toBe(CAPACITY)
  })

  test('says how many seats are left when the group does not fit', async () => {
    await hold('user-1', 6)

    expect(await hold('user-2', 3)).toEqual({ status: 'full', seatsLeft: 2 })
    expect(await hold('user-2', 2)).toMatchObject({ status: 'held' })
  })

  test('gives the seats back after 15 minutes', async () => {
    await hold('user-1', CAPACITY)

    const justBefore = new Date(AFTER_EXPIRY.getTime() - 1)
    expect(await hold('user-2', 1, { now: justBefore })).toMatchObject({ status: 'full' })
    expect(await hold('user-2', 1, { now: AFTER_EXPIRY })).toMatchObject({ status: 'held' })
  })

  test('never gives back confirmed seats', async () => {
    const id = await holdId('user-1', CAPACITY)
    await db.update(bookings).set({ status: 'confirmed' }).where(eq(bookings.id, id))

    expect(await hold('user-2', 1, { now: AFTER_EXPIRY })).toMatchObject({ status: 'full' })
  })

  test('changes the group size of the same hold without adding time', async () => {
    const first = await holdId('user-1', 6)
    const later = new Date('2027-01-01T03:10:00Z')

    expect(await holdId('user-1', CAPACITY, { now: later })).toBe(first)

    const [saved] = await db.select().from(bookings)
    expect(saved).toMatchObject({ people: CAPACITY, heldUntil: AFTER_EXPIRY })
  })

  test('starts a new hold when the old one has run out', async () => {
    const first = await holdId('user-1', 1)
    const second = await holdId('user-1', 1, { now: AFTER_EXPIRY })

    expect(second).not.toBe(first)
  })

  test('choosing another round moves the hold, without adding time', async () => {
    const first = await holdId('user-1', CAPACITY)
    const later = new Date('2027-01-01T03:10:00Z')

    expect(await holdId('user-1', 1, { roundId: sunday, now: later })).toBe(first)

    const [saved] = await db.select().from(bookings)
    expect(saved).toMatchObject({ roundId: sunday, people: 1, heldUntil: AFTER_EXPIRY })

    expect(await hold('user-2', CAPACITY)).toMatchObject({ status: 'held' })
  })

  test('allows three new holds an hour, so nobody can keep seats without paying', async () => {
    const minutesLater = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000)
    for (const minutes of [0, 15, 30]) await holdId('user-1', 1, { now: minutesLater(minutes) })

    expect(await hold('user-1', 1, { now: minutesLater(45) })).toEqual({ status: 'tooMany' })
    expect(await hold('user-2', 1, { now: minutesLater(45) })).toMatchObject({ status: 'held' })
    expect(await hold('user-1', 1, { now: minutesLater(60) })).toMatchObject({ status: 'held' })
  })

  test('forgets the guests and note of a hold that ran out', async () => {
    const id = await holdId('user-1', 2)
    const guests = [{ name: 'Nok', phone: undefined }]
    await saveGuests({ bookingId: id, userId: 'user-1', guests, note: 'No nuts', now: NOW })

    await holdId('user-1', 2, { now: AFTER_EXPIRY })

    expect(await db.$count(bookingGuests)).toBe(0)
    const [old] = await db.select().from(bookings).where(eq(bookings.id, id))
    expect(old).toMatchObject({ status: 'released', noteToTeacher: null })
  })

  test('keeps the current hold when the other round is full', async () => {
    const first = await holdId('user-1', 2)
    await hold('user-2', CAPACITY, { roundId: sunday })

    expect(await hold('user-1', 1, { roundId: sunday })).toMatchObject({ status: 'full' })
    expect(await getBooking(first, 'user-1', 'en', NOW)).toMatchObject({ isHeld: true })
  })

  test('one person pressing twice at once ends up with one hold', async () => {
    const results = await Promise.all([
      hold('user-1', 1),
      hold('user-1', 1, { roundId: sunday }),
      hold('user-1', 1),
    ])

    expect(results.every(({ status }) => status === 'held')).toBe(true)
    expect(await db.$count(bookings, eq(bookings.status, 'held'))).toBe(1)
  })

  test('refuses a round that has started or does not exist', async () => {
    const started = new Date('2027-01-09T03:00:00Z')

    expect(await hold('user-1', 1, { now: started })).toEqual({ status: 'closed' })
    expect(await hold('user-1', 1, { roundId: crypto.randomUUID() })).toEqual({ status: 'closed' })
  })
})

describe('seats shown on the workshop page', () => {
  const seatsTaken = async (userId?: string, now = NOW) =>
    (await getWorkshop('kanom', 'en', { now, userId }))?.rounds.map((round) => round.seatsTaken)

  test('count holds that are still running, for each round', async () => {
    await hold('user-1', 3)
    await hold('user-2', 2)

    expect(await seatsTaken()).toEqual([5, 0])
    expect(await seatsTaken(undefined, AFTER_EXPIRY)).toEqual([0, 0])
  })

  test('leave out the visitor’s own hold, which they can still change', async () => {
    await hold('user-1', 3)
    await hold('user-2', 2)

    expect(await seatsTaken('user-1')).toEqual([2, 0])
  })
})

describe('the booking page', () => {
  test('opens only for the person who booked', async () => {
    const id = await holdId('user-1', 2)

    expect(await getBooking(id, 'user-1', 'en', NOW)).toMatchObject({
      isHeld: true,
      people: 2,
      priceSatang: 65_000,
      workshop: { slug: 'kanom', title: 'Kanom' },
      booker: { name: 'Name 1', phone: '0812345678' },
    })
    expect(await getBooking(id, 'user-2', 'en', NOW)).toBeNull()
  })

  test('knows when the time has run out', async () => {
    const id = await holdId('user-1', 2)

    expect(await getBooking(id, 'user-1', 'en', AFTER_EXPIRY)).toMatchObject({ isHeld: false })
  })
})

describe('saving who is coming', () => {
  const guests = [{ name: 'Nok', phone: '0899999999' }]
  const save = (bookingId: string, change = {}) =>
    saveGuests({ bookingId, userId: 'user-1', guests, note: 'No nuts', now: NOW, ...change })

  test('saves guests and the note, and replaces them the next time', async () => {
    const id = await holdId('user-1', 2)

    await save(id)
    expect(await save(id, { guests: [{ name: 'Fah', phone: undefined }], note: '' })).toBe('saved')

    expect(await getBooking(id, 'user-1', 'en', NOW)).toMatchObject({
      guests: [{ name: 'Fah', phone: null }],
      noteToTeacher: null,
    })
  })

  test('refuses the wrong number of guests, someone else’s booking and a late save', async () => {
    const id = await holdId('user-1', 2)

    expect(await save(id, { guests: [] })).toBe('invalid')
    expect(await save(id, { userId: 'user-2' })).toBe('expired')
    expect(await save(id, { now: AFTER_EXPIRY })).toBe('expired')
    expect(await db.$count(bookingGuests)).toBe(0)
  })

  test('drops guests who no longer fit when the group gets smaller', async () => {
    const id = await holdId('user-1', 2)
    await save(id)

    await hold('user-1', 1)

    expect(await db.$count(bookingGuests)).toBe(0)
  })
})
