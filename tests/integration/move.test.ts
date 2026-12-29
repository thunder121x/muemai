import { eq } from 'drizzle-orm'
import { afterAll, beforeEach, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import { bookings, houses, user, workshopRounds, workshops } from '@/db/schema'
import { holdSeats } from '@/features/booking/hold'
import { closeCancelledRounds } from '@/features/payment/close-cancelled-rounds'
import { cancelRound } from '@/features/teach/rounds/change-rounds'
import { getScannedRound } from '@/features/teach/scanned-round'
import { cancelBooking } from '@/features/tickets/cancel-booking'
import { moveBooking, moveSchema } from '@/features/tickets/move-booking'
import { acceptTransfer, createTransfer } from '@/features/tickets/transfer'

const DAY = 86_400_000
const PRICE = 65_000
const now = new Date('2027-01-02T03:00:00Z')
const inDays = (days: number) => new Date(now.getTime() + days * DAY)

let workshopId: string
let oldId: string
let newId: string

async function clear() {
  await db.delete(bookings)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

async function addWorkshop(slug: string) {
  const [house] = await db.select().from(houses)
  const [workshop] = await db
    .insert(workshops)
    .values({
      houseId: house!.id,
      slug,
      craft: 'cooking',
      titleTh: 'ขนม',
      titleEn: 'Kanom',
      imagePath: '/x.jpg',
      imageAltTh: 'ภาพ',
      imageAltEn: 'Photo',
      priceSatang: PRICE,
      durationMinutes: 180,
      groupSize: 4,
    })
    .returning()
  return workshop!.id
}

async function addRound(days: number, change: Partial<typeof workshopRounds.$inferInsert> = {}) {
  const [round] = await db
    .insert(workshopRounds)
    .values({
      workshopId,
      startsAt: inDays(days),
      endsAt: new Date(inDays(days).getTime() + DAY / 8),
      capacity: 4,
      ...change,
    })
    .returning()
  return round!.id
}

async function addBooking(userId: string, roundId: string, people = 2) {
  const [booking] = await db
    .insert(bookings)
    .values({
      userId,
      roundId,
      status: 'confirmed',
      people,
      priceSatang: PRICE,
      heldUntil: now,
      noteToTeacher: 'No nuts',
    })
    .returning()
  return booking!.id
}

const get = async (id: string) => (await db.select().from(bookings).where(eq(bookings.id, id)))[0]!

const move = (bookingId: string, change: Partial<Parameters<typeof moveBooking>[0]> = {}) =>
  moveBooking({ bookingId, roundId: newId, userId: 'fah', now, ...change })

beforeEach(async () => {
  await clear()
  await db.insert(user).values(
    ['fah', 'nok'].map((id) => ({
      id,
      name: id,
      lastName: 'Jaidee',
      email: `${id}@example.com`,
      phone: '0812345678',
      termsAcceptedAt: now,
    })),
  )
  const place = { districtTh: 'เมือง', districtEn: 'Mueang', provinceTh: 'เลย', provinceEn: 'Loei' }
  await db
    .insert(houses)
    .values({ slug: 'baan', nameTh: 'บ้าน', nameEn: 'Baan', ownerId: 'nok', ...place })
  workshopId = await addWorkshop('kanom')
  oldId = await addRound(7)
  newId = await addRound(14)
})

afterAll(async () => {
  await clear()
  await closeDb()
})

test('moves once, keeping the price, the group and the note', async () => {
  const id = await addBooking('fah', oldId)
  await db.update(workshops).set({ priceSatang: PRICE * 2 })

  expect(await move(id)).toBe('moved')
  expect(await get(id)).toMatchObject({
    roundId: newId,
    status: 'confirmed',
    people: 2,
    priceSatang: PRICE,
    noteToTeacher: 'No nuts',
    movedAt: now,
  })
  expect(await move(id, { roundId: oldId })).toBe('closed')
  // The old seats are free again.
  expect(await holdSeats({ userId: 'nok', roundId: oldId, people: 4, now })).toMatchObject({
    status: 'held',
  })
})

test('is free until 7 days before the class', async () => {
  const id = await addBooking('fah', oldId)
  expect(await move(id, { now: inDays(1) })).toBe('closed')
  expect(await move(id, { now: inDays(20) })).toBe('closed')
  expect((await get(id)).roundId).toBe(oldId)
})

test('the way an ID is written does not matter', () => {
  const [bookingId, roundId] = [crypto.randomUUID(), crypto.randomUUID()]
  const written = { bookingId, roundId: roundId.toUpperCase() }
  expect(moveSchema.parse(written)).toEqual({ bookingId, roundId })
})

test('only their own paid booking, and only to another open date of the same class', async () => {
  const id = await addBooking('fah', oldId)
  expect(await move(id, { userId: 'nok' })).toBe('closed')
  expect(await move(id, { roundId: oldId })).toBe('closed')
  expect(await move(id, { roundId: crypto.randomUUID() })).toBe('gone')
  expect(await move(id, { roundId: await addRound(21, { cancelledAt: now }) })).toBe('gone')
  expect(await move(id, { roundId: await addRound(-1) })).toBe('gone')
  const other = await addRound(21, { workshopId: await addWorkshop('other') })
  expect(await move(id, { roundId: other })).toBe('gone')

  await db.update(bookings).set({ status: 'held' }).where(eq(bookings.id, id))
  expect(await move(id)).toBe('closed')
})

test('needs a seat for everyone, and seats this person is holding are not free', async () => {
  const id = await addBooking('fah', oldId)
  await holdSeats({ userId: 'fah', roundId: newId, people: 3, now })
  expect(await move(id)).toBe('full')
  expect((await get(id)).movedAt).toBeNull()
})

test('a link sent to a friend stops working', async () => {
  const id = await addBooking('fah', oldId)
  const token = (await createTransfer({ bookingId: id, userId: 'fah', now }))!
  expect(await move(id)).toBe('moved')
  expect(await acceptTransfer({ token, userId: 'nok', now })).toEqual({ status: 'invalid' })
})

test('two people can swap dates at the same moment', async () => {
  for (let round = 0; round < 5; round += 1) {
    await db.delete(bookings)
    const [mine, theirs] = [await addBooking('fah', oldId), await addBooking('nok', newId)]
    expect(
      await Promise.all([move(mine), move(theirs, { userId: 'nok', roundId: oldId })]),
    ).toEqual(['moved', 'moved'])
  }
})

test('moving and booking the last seats at the same moment never sells them twice', async () => {
  await addBooking('nok', newId)
  for (let round = 0; round < 5; round += 1) {
    await db.delete(bookings).where(eq(bookings.userId, 'fah'))
    await db.delete(bookings).where(eq(bookings.status, 'held'))
    const id = await addBooking('fah', oldId)
    const [moved, held] = await Promise.all([
      move(id),
      holdSeats({ userId: 'nok', roundId: newId, people: 2, now }),
    ])
    expect([moved === 'moved', held.status === 'held'].filter(Boolean)).toHaveLength(1)
  }
})

test('moving twice, or moving and cancelling, at the same moment', async () => {
  const id = await addBooking('fah', oldId)
  const third = await addRound(21)
  const both = await Promise.all([move(id), move(id, { roundId: third })])
  expect(both.toSorted()).toEqual(['closed', 'moved'])

  const next = await addBooking('fah', oldId, 1)
  const [moved, cancelled] = await Promise.all([
    move(next),
    cancelBooking({ bookingId: next, userId: 'fah', expectedRefund: PRICE, now }),
  ])
  // Either order is fine: both dates still give everything back.
  expect(cancelled).toBe('cancelled')
  expect(await get(next)).toMatchObject({
    status: 'cancelled',
    refundSatang: PRICE,
    roundId: moved === 'moved' ? newId : oldId,
  })
})

test.each(['old', 'new'])('the teacher cancels the %s date at the same moment', async (which) => {
  for (let round = 0; round < 5; round += 1) {
    await db.delete(bookings)
    await db.update(workshopRounds).set({ cancelledAt: null })
    const id = await addBooking('fah', oldId)
    const cancelledId = which === 'old' ? oldId : newId
    const [moved, cancelled] = await Promise.all([
      move(id),
      cancelRound({ userId: 'nok', roundId: cancelledId, reason: 'Ill', now }),
    ])
    await closeCancelledRounds({ roundId: cancelledId })

    expect(cancelled).toBe('cancelled')
    const saved = await get(id)
    expect(saved.roundId).toBe(moved === 'moved' ? newId : oldId)
    // Nobody is left in the cancelled class, and they get everything back.
    expect(saved).toMatchObject(
      saved.roundId === cancelledId
        ? { status: 'cancelled', refundSatang: 2 * PRICE }
        : { status: 'confirmed', refundSatang: null },
    )
  }
})

test('an old picture of the ticket leads the teacher to the new date', async () => {
  const id = await addBooking('fah', oldId)
  await move(id)
  expect(await getScannedRound(id, 'nok')).toBe(newId)
  expect(await getScannedRound(id, 'fah')).toBeUndefined()
})
