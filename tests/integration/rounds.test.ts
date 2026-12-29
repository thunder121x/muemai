import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { closeDb, db } from '@/db/client'
import { bookings, houses, user, workshopRounds, workshops } from '@/db/schema'
import { env } from '@/env'
import { holdSeats } from '@/features/booking/hold'
import { getBooking } from '@/features/booking/queries'
import { getHand } from '@/features/hand/queries'
import { getHouse } from '@/features/houses/queries'
import { closeCancelledRounds, finishPayments } from '@/features/payment/close-cancelled-rounds'
import { settlePayment } from '@/features/payment/settle-payment'
import { startPayment } from '@/features/payment/start-payment'
import { retryRefunds } from '@/features/payment/unfinished'
import { searchWorkshops } from '@/features/search/queries'
import { getAttendance, getTeachingRounds } from '@/features/teach/queries'
import { cancelRound, changeSeats, openRound } from '@/features/teach/rounds/change-rounds'
import { getComingRounds, getOpenClasses } from '@/features/teach/rounds/queries'
import { cancelBooking } from '@/features/tickets/cancel-booking'
import { getTickets } from '@/features/tickets/queries'
import { acceptTransfer, createTransfer } from '@/features/tickets/transfer'
import { getUpcomingBeginnerWorkshops, getWorkshop } from '@/features/workshops/queries'
import { stripe } from '@/lib/stripe'
import { createFakeStripe } from '../fake-stripe/server'

const HOUR = 3_600_000
const PRICE = 65_000

const fake = createFakeStripe()
let now: Date
let houseId: string
let workshopId: string
let roundId: string

async function clear() {
  await db.delete(bookings)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

const inHours = (hours: number) => new Date(now.getTime() + hours * HOUR)
const getBookings = () => db.select().from(bookings).orderBy(bookings.userId)

async function hold(userId: string, people = 2) {
  const held = await holdSeats({ userId, roundId, people, now })
  if (held.status !== 'held') throw new Error(held.status)
  await startPayment({ bookingId: held.bookingId, userId, locale: 'en', now })
  const [saved] = await db.select().from(bookings).where(eq(bookings.id, held.bookingId))
  return { bookingId: held.bookingId, sessionId: saved!.checkoutSessionId! }
}

async function book(userId: string, people = 2) {
  const booking = await hold(userId, people)
  fake.pay(booking.sessionId)
  expect(await settlePayment(booking.sessionId)).toBe('confirmed')
  return booking
}

const cancel = (change = {}) =>
  cancelRound({ userId: 'teacher', roundId, reason: 'ครูไม่สบาย', now, ...change })
const open = (startsAt: Date, change = {}) =>
  openRound({ userId: 'teacher', workshopId, startsAt, capacity: 6, now, ...change })

beforeAll(() => fake.listen(Number(new URL(env.STRIPE_API_URL!).port)))

beforeEach(async () => {
  vi.restoreAllMocks()
  fake.reset()
  await clear()
  now = new Date()
  await db.insert(user).values(
    ['teacher', 'other', 'fah', 'nok'].map((id) => ({
      id,
      name: id,
      lastName: 'Jaidee',
      email: `${id}@example.com`,
      phone: '0812345678',
      termsAcceptedAt: now,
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
      priceSatang: PRICE,
      durationMinutes: 180,
      groupSize: 8,
      isBeginnerFriendly: true,
    })
    .returning()
  workshopId = workshop!.id
  const [round] = await db
    .insert(workshopRounds)
    .values({ workshopId, startsAt: inHours(24), endsAt: inHours(27), capacity: 6 })
    .returning()
  roundId = round!.id
})

afterAll(async () => {
  await clear()
  await closeDb()
  await fake.close()
})

describe('opening a date', () => {
  test('uses the length of the class', async () => {
    expect(await open(inHours(48))).toBe('opened')
    const [, added] = await getComingRounds({ houseId, locale: 'en', now })
    expect(added).toMatchObject({ endsAt: inHours(51), capacity: 6, people: 0, title: 'Kanom' })
    expect(await getOpenClasses(houseId, 'th')).toMatchObject([{ title: 'ขนม', groupSize: 8 }])
  })

  test.each([
    [-1, 'tooSoon'],
    [1, 'tooSoon'],
    [24 * 400, 'tooFar'],
    // The other class is from 24 to 27, and this one takes 3 hours.
    [22, 'overlap'],
    [26, 'overlap'],
    [21, 'opened'],
    [27, 'opened'],
  ])('%i hours from now: %s', async (hours, result) => {
    expect(await open(inHours(hours))).toBe(result)
  })

  test('is only for the teacher of the class', async () => {
    expect(await open(inHours(48), { userId: 'other' })).toBe('gone')
    expect(await open(inHours(48), { userId: 'fah' })).toBe('gone')
  })

  test('twice at once adds only one', async () => {
    const results = await Promise.all([open(inHours(48)), open(inHours(49))])
    expect(results.toSorted()).toEqual(['opened', 'overlap'])
  })

  test('works again at a time that was cancelled', async () => {
    await cancel()
    expect(await open(inHours(24))).toBe('opened')
  })
})

describe('changing the seats', () => {
  const change = (capacity: number, userId = 'teacher') =>
    changeSeats({ userId, roundId, capacity, now })

  test('never goes below the people who booked or are paying', async () => {
    await book('fah')
    await hold('nok', 3)
    expect(await change(4)).toEqual({ status: 'tooFew', taken: 5 })
    expect(await change(5)).toEqual({ status: 'changed' })
    expect(await change(10, 'other')).toEqual({ status: 'gone' })
    expect((await getComingRounds({ houseId, locale: 'th', now }))[0]?.capacity).toBe(5)
  })
})

describe('cancelling a date', () => {
  test('gives everyone all their money back, however late it is', async () => {
    const [fah, nok] = [await book('fah'), await book('nok', 1)]
    expect((await getComingRounds({ houseId, locale: 'th', now }))[0]).toMatchObject({
      people: 3,
      paidSatang: 3 * PRICE,
    })

    expect(await cancel()).toBe('cancelled')
    await finishPayments(await closeCancelledRounds({ roundId }))

    // Which one goes first doesn't matter.
    expect(fake.getRefunds().toSorted((a, b) => a - b)).toEqual([PRICE, 2 * PRICE])
    expect(await getBookings()).toMatchObject([
      { id: fah.bookingId, status: 'cancelled', refundSatang: 2 * PRICE, cancelledAt: now },
      { id: nok.bookingId, status: 'cancelled', refundSatang: PRICE, cancelledAt: now },
    ])
    // Doing it again changes nothing.
    await retryRefunds()
    expect(fake.getRefunds()).toHaveLength(2)

    const { cancelled, upcoming } = await getTickets('fah', 'th', now)
    expect(upcoming).toEqual([])
    expect(cancelled).toMatchObject([{ cancelReason: 'ครูไม่สบาย', refundSatang: 2 * PRICE }])
  })

  test('hides it everywhere', async () => {
    await cancel()
    expect((await getWorkshop('kanom', 'th', { now }))?.rounds).toEqual([])
    expect((await getWorkshop('kanom', 'th', { now, roundId }))?.rounds).toEqual([])
    expect(await getUpcomingBeginnerWorkshops('th', { now })).toEqual([])
    expect(await searchWorkshops({}, 'th', { now })).toEqual([])
    expect(await getHouse('baan', 'th', { now })).toMatchObject({ classes: [], groupSize: null })
    expect(await getTeachingRounds(houseId, 'th', now)).toEqual([])
    expect(await getComingRounds({ houseId, locale: 'th', now })).toEqual([])
    expect(await getAttendance({ roundId, userId: 'teacher', locale: 'th', now })).toBeNull()
    expect((await holdSeats({ userId: 'fah', roundId, people: 1, now })).status).toBe('closed')
  })

  test('someone who is just paying gets it all back too', async () => {
    const { bookingId, sessionId } = await hold('fah')
    expect(await cancel({ reason: '' })).toBe('needReason')
    await cancel()
    fake.pay(sessionId)
    expect(await settlePayment(sessionId)).toBe('refunded')
    expect(fake.getRefunds()).toEqual([2 * PRICE])
    // The page they come back to says why.
    expect(await getBooking(bookingId, 'fah', 'th', now)).toMatchObject({
      isClassCancelled: true,
      cancelReason: 'ครูไม่สบาย',
    })
  })

  test('closes payment pages that are still open', async () => {
    const { bookingId } = await hold('fah')
    await cancel()
    const payments = await closeCancelledRounds({ roundId })
    expect(payments).toMatchObject({ owed: [], unpaid: [expect.any(String)] })
    await finishPayments(payments)
    expect((await getBookings())[0]).toMatchObject({ id: bookingId, status: 'released' })
    expect(await startPayment({ bookingId, userId: 'fah', locale: 'en', now })).toEqual({
      status: 'expired',
    })
  })

  test('is finished later when it stops halfway', async () => {
    const { bookingId } = await book('fah')
    await cancel()

    expect((await getHand('fah', 'th', now)).classes).toEqual([])

    // Nobody can get half the money by cancelling themselves, or hand over the ticket.
    const own = { bookingId, userId: 'fah', now }
    expect(await cancelBooking({ ...own, expectedRefund: 0 })).toBe('closed')
    expect(await createTransfer(own)).toBeUndefined()

    await retryRefunds('nok')
    expect(fake.getRefunds()).toHaveLength(0)
    await retryRefunds('fah')
    expect(fake.getRefunds()).toEqual([2 * PRICE])
  })

  test('closes open payment pages, and pays back the others, when it is finished later', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { sessionId } = await hold('fah')
    const { bookingId } = await book('nok', 1)
    await cancel()
    expect(await retryRefunds()).toEqual({ done: 1, failed: 0 })
    expect(fake.getRefunds()).toEqual([PRICE])
    expect((await getBooking(bookingId, 'nok', 'th', now))?.status).toBe('cancelled')
    expect((await stripe!.checkout.sessions.retrieve(sessionId)).status).toBe('expired')
  })

  test('a ticket link that is already sent stops working', async () => {
    const { bookingId } = await book('fah')
    const token = (await createTransfer({ bookingId, userId: 'fah', now }))!
    await cancel()
    await acceptTransfer({ token, userId: 'nok', now })
    expect(await getBookings()).toMatchObject([{ userId: 'fah' }])
  })

  test('stays owed when Stripe can’t be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await book('fah')
    await cancel()
    fake.setDown(true)
    await finishPayments(await closeCancelledRounds({ roundId }))
    expect((await getBookings())[0]?.refundedAt).toBeNull()

    fake.setDown(false)
    expect(await retryRefunds()).toEqual({ done: 1, failed: 0 })
  })

  test('at the same moment as someone cancels refunds them once', async () => {
    const { bookingId } = await book('fah')
    const [own, date] = await Promise.all([
      cancelBooking({ bookingId, userId: 'fah', expectedRefund: 0, now }),
      cancel(),
    ])
    expect(date).toBe('cancelled')
    await finishPayments(await closeCancelledRounds({ roundId }))
    expect(fake.getRefunds()).toEqual(own === 'closed' ? [2 * PRICE] : [])
  })

  test('makes someone who cancels a moment later wait, so they get everything back', async () => {
    const { bookingId } = await book('fah')
    const own = await db.transaction(async (tx) => {
      await tx
        .update(workshopRounds)
        .set({ cancelledAt: now, cancelReason: 'ครูไม่สบาย' })
        .where(eq(workshopRounds.id, roundId))
      const cancelling = cancelBooking({ bookingId, userId: 'fah', expectedRefund: 0, now })
      await new Promise((resolve) => setTimeout(resolve, 200))
      return { cancelling }
    })
    expect(await own.cancelling).toBe('closed')
    await finishPayments(await closeCancelledRounds({ roundId }))
    expect(fake.getRefunds()).toEqual([2 * PRICE])
  })

  test('refunds the friend who paid, and tells both', async () => {
    const { bookingId } = await book('fah')
    const token = (await createTransfer({ bookingId, userId: 'fah', now }))!
    await acceptTransfer({ token, userId: 'nok', now })
    await cancel()
    await finishPayments(await closeCancelledRounds({ roundId }))

    expect((await getTickets('nok', 'en', now)).cancelled).toMatchObject([{ isPaidByOther: true }])
    const { sent, cancelled } = await getTickets('fah', 'en', now)
    expect(cancelled).toEqual([])
    expect(sent).toMatchObject([{ isClassCancelled: true, refundSatang: 2 * PRICE }])
  })

  test('someone who cancelled before is not told again', async () => {
    const { bookingId } = await book('fah')
    await cancelBooking({ bookingId, userId: 'fah', expectedRefund: 0, now: inHours(-1) })
    await cancel()
    await closeCancelledRounds({ roundId })
    expect((await getTickets('fah', 'th', now)).cancelled).toEqual([])
    expect((await getBooking(bookingId, 'fah', 'th', now))?.isClassCancelled).toBe(false)
    expect((await getBookings())[0]?.refundSatang).toBe(0)
  })

  test('needs a reason once someone has paid', async () => {
    await book('fah')
    expect(await cancel({ reason: '' })).toBe('needReason')
  })

  test('is only for its own teacher, once, before it starts', async () => {
    expect(await cancel({ userId: 'other' })).toBe('gone')
    expect(await cancel({ now: inHours(24) })).toBe('gone')
    expect(await cancel({ reason: '' })).toBe('cancelled')
    expect(await cancel()).toBe('gone')
  })
})
