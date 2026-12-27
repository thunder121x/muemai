import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { closeDb, db } from '@/db/client'
import { bookingGuests, bookings, houses, user, workshopRounds, workshops } from '@/db/schema'
import { env } from '@/env'
import { saveGuests } from '@/features/booking/guests'
import { holdSeats } from '@/features/booking/hold'
import { getBooking } from '@/features/booking/queries'
import { reopenRefund, settlePayment } from '@/features/payment/settle-payment'
import { startPayment } from '@/features/payment/start-payment'
import { retryRefunds } from '@/features/payment/unfinished'
import { cancelBooking } from '@/features/tickets/cancel-booking'
import { getTickets } from '@/features/tickets/queries'
import {
  acceptTransfer,
  createTransfer,
  getTransfer,
  revokeTransfer,
} from '@/features/tickets/transfer'
import { getUpcomingBeginnerWorkshops, getWorkshop } from '@/features/workshops/queries'
import { createFakeStripe } from '../fake-stripe/server'

const HOUR = 3_600_000
const DAY = 24 * HOUR
const TOTAL = 130_000

const fake = createFakeStripe()
let now: Date
let roundId: string

async function clear() {
  await db.delete(bookings)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

const moveRound = (startsAt: Date) =>
  db
    .update(workshopRounds)
    .set({ startsAt, endsAt: new Date(startsAt.getTime() + HOUR) })
    .where(eq(workshopRounds.id, roundId))

const inDays = (days: number) => new Date(now.getTime() + days * DAY)

const getSaved = async (id: string) =>
  (await db.select().from(bookings).where(eq(bookings.id, id)))[0]!

/** A paid booking for two, for a class that many days away. */
async function book(days: number) {
  const held = await holdSeats({ userId: 'user-1', roundId, people: 2, now })
  if (held.status !== 'held') throw new Error(held.status)
  const { bookingId } = held
  const guests = [{ name: 'Nok', phone: '0899999999' }]
  await saveGuests({ bookingId, userId: 'user-1', guests, note: 'No nuts', now })
  await startPayment({ bookingId, userId: 'user-1', locale: 'en', now })
  const sessionId = (await getSaved(bookingId)).checkoutSessionId!
  fake.pay(sessionId)
  await settlePayment(sessionId)
  await moveRound(inDays(days))
  return { bookingId, sessionId }
}

const cancel = (bookingId: string, expectedRefund: number, change = {}) =>
  cancelBooking({ bookingId, expectedRefund, userId: 'user-1', now, ...change })

beforeAll(() => fake.listen(Number(new URL(env.STRIPE_API_URL!).port)))

beforeEach(async () => {
  vi.restoreAllMocks()
  fake.reset()
  await clear()
  now = new Date()
  await db.insert(user).values(
    ['user-1', 'user-2'].map((id) => ({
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
    .values({ slug: 'baan', nameTh: 'บ้าน', nameEn: 'Baan', ...place })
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
      priceSatang: TOTAL / 2,
      durationMinutes: 180,
      groupSize: 8,
      isBeginnerFriendly: true,
    })
    .returning()
  const [round] = await db
    .insert(workshopRounds)
    .values({
      workshopId: workshop!.id,
      startsAt: inDays(10),
      endsAt: new Date(inDays(10).getTime() + HOUR),
      capacity: 2,
    })
    .returning()
  roundId = round!.id
})

afterAll(async () => {
  await clear()
  await closeDb()
  await fake.close()
})

describe('cancelling', () => {
  test.each([
    [8, TOTAL],
    [4, TOTAL / 2],
    [1, 0],
  ])('%i days before gives back %i satang, once', async (days, refund) => {
    const { bookingId, sessionId } = await book(days)

    const results = await Promise.all([cancel(bookingId, refund), cancel(bookingId, refund)])
    // Stripe may repeat its message about the payment at any time.
    await settlePayment(sessionId)
    await retryRefunds()

    expect(results.toSorted()).toEqual(['cancelled', 'closed'])
    expect(fake.getRefunded(sessionId)).toBe(refund)
    const saved = await getSaved(bookingId)
    expect(saved).toMatchObject({ status: 'cancelled', refundSatang: refund })
    expect(saved.refundedAt !== null).toBe(refund > 0)
  })

  test('frees the seats and forgets who was coming', async () => {
    const { bookingId } = await book(8)
    const other = { userId: 'user-2', roundId, people: 2, now }
    expect(await holdSeats(other)).toMatchObject({ status: 'full' })

    await cancel(bookingId, TOTAL)

    expect(await holdSeats(other)).toMatchObject({ status: 'held' })
    expect(await db.$count(bookingGuests)).toBe(0)
    expect((await getSaved(bookingId)).noteToTeacher).toBeNull()
  })

  test('stops when the refund is not the one that was shown', async () => {
    const { bookingId, sessionId } = await book(4)

    expect(await cancel(bookingId, TOTAL)).toBe('changed')
    expect(await getSaved(bookingId)).toMatchObject({ status: 'confirmed' })
    expect(fake.getRefunded(sessionId)).toBe(0)
  })

  test('refuses someone else, a class that has started and a booking that is not paid', async () => {
    const { bookingId } = await book(8)
    expect(await cancel(bookingId, TOTAL, { userId: 'user-2' })).toBe('closed')
    await moveRound(now)
    expect(await cancel(bookingId, 0)).toBe('closed')

    await db.update(bookings).set({ status: 'held' })
    await moveRound(inDays(8))
    expect(await cancel(bookingId, TOTAL)).toBe('closed')
  })

  test('still cancels when Stripe is unreachable, and sends the money later', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { bookingId, sessionId } = await book(4)
    fake.setDown(true)

    expect(await cancel(bookingId, TOTAL / 2)).toBe('cancelled')
    expect((await getSaved(bookingId)).refundedAt).toBeNull()

    fake.setDown(false)
    expect(await retryRefunds()).toEqual({ done: 1, failed: 0 })
    expect(fake.getRefunded(sessionId)).toBe(TOTAL / 2)
  })

  test('never sends half twice when saving the first one failed', async () => {
    const { bookingId, sessionId } = await book(4)
    await cancel(bookingId, TOTAL / 2)
    await db.update(bookings).set({ refundedAt: null })

    await retryRefunds()

    expect(fake.getRefunded(sessionId)).toBe(TOTAL / 2)
    expect((await getSaved(bookingId)).refundedAt).toBeInstanceOf(Date)
  })

  test('sends half once when two retries run at the same moment', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { bookingId, sessionId } = await book(4)
    fake.setRefundStatus('unreachable')
    await cancel(bookingId, TOTAL / 2)
    fake.setRefundStatus('succeeded')
    fake.slowDownRefunds()

    await Promise.all([1, 2, 3].map(() => settlePayment(sessionId)))

    expect(fake.getRefunded(sessionId)).toBe(TOTAL / 2)
  })

  test('sends half again when the bank turns the first one down later', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { bookingId, sessionId } = await book(4)
    await cancel(bookingId, TOTAL / 2)
    fake.turnDownRefunds()
    expect(await retryRefunds()).toEqual({ done: 0, failed: 0 })

    await reopenRefund(`pi_${sessionId}`)

    expect(await retryRefunds('user-2')).toEqual({ done: 0, failed: 0 })
    expect(await retryRefunds('user-1')).toEqual({ done: 1, failed: 0 })
    expect(fake.getRefunded(sessionId)).toBe(TOTAL / 2)
  })
})

describe('my tickets', () => {
  const list = async (userId = 'user-1', at = now) => {
    const { upcoming, past } = await getTickets(userId, 'en', at)
    return [upcoming.length, past.length]
  }

  test('are upcoming until the class ends, and only mine', async () => {
    await book(8)

    expect((await getTickets('user-1', 'en', now)).upcoming[0]).toMatchObject({
      people: 2,
      workshop: { title: 'Kanom', slug: 'kanom' },
    })
    expect(await list('user-1', new Date(inDays(8).getTime() + HOUR / 2))).toEqual([1, 0])
    expect(await list('user-1', inDays(9))).toEqual([0, 1])
    expect(await list('user-2')).toEqual([0, 0])
  })

  test('leave out unpaid and cancelled bookings', async () => {
    const { bookingId } = await book(8)
    await cancel(bookingId, TOTAL)
    await holdSeats({ userId: 'user-1', roundId, people: 1, now })

    expect(await list()).toEqual([0, 0])
  })
})

describe('sending a ticket to a friend', () => {
  const create = async (bookingId: string, change = {}) =>
    (await createTransfer({ bookingId, userId: 'user-1', now, ...change }))!
  const accept = (token: string, change = {}) =>
    acceptTransfer({ token, userId: 'user-2', now, ...change })

  test('moves the whole ticket, once, and keeps nothing the sender wrote for the teacher', async () => {
    const { bookingId } = await book(1)
    const token = await create(bookingId)

    expect(await getTransfer(token, 'en', now)).toMatchObject({
      senderName: 'user-1',
      ownerId: 'user-1',
      people: 2,
      workshop: { title: 'Kanom' },
    })
    expect(await accept(token)).toEqual({ status: 'accepted', bookingId })
    expect(await accept(token)).toEqual({ status: 'invalid' })
    expect(await getTransfer(token, 'en', now)).toBeNull()

    expect(await getBooking(bookingId, 'user-1', 'en', now)).toBeNull()
    expect(await getBooking(bookingId, 'user-2', 'en', now)).toMatchObject({
      status: 'confirmed',
      isPaidByOther: true,
      noteToTeacher: null,
    })
    expect((await getTickets('user-2', 'en', now)).upcoming).toHaveLength(1)
    const mine = await getTickets('user-1', 'en', now)
    expect([mine.upcoming.length, mine.sent.length]).toEqual([0, 1])
  })

  test('does not store the secret part of the link', async () => {
    const { bookingId } = await book(1)
    const token = await create(bookingId)

    expect(JSON.stringify(await getSaved(bookingId))).not.toContain(token)
  })

  test('a new link stops the old one, and a link can be withdrawn', async () => {
    const { bookingId } = await book(1)
    const first = await create(bookingId)
    const second = await create(bookingId)
    expect(await accept(first)).toEqual({ status: 'invalid' })

    expect(await revokeTransfer({ bookingId, userId: 'user-2' })).toBe(false)
    expect(await getTransfer(second, 'en', now)).not.toBeNull()
    expect(await revokeTransfer({ bookingId, userId: 'user-1' })).toBe(true)
    expect(await accept(second)).toEqual({ status: 'invalid' })
  })

  test('refuses other people’s tickets, a started class, a cancelled ticket and your own link', async () => {
    const { bookingId } = await book(8)
    expect(await createTransfer({ bookingId, userId: 'user-2', now })).toBeUndefined()

    const token = await create(bookingId)
    expect(await accept(token, { userId: 'user-1' })).toEqual({ status: 'own' })
    expect(await accept(token, { now: inDays(8) })).toEqual({ status: 'invalid' })
    expect(await createTransfer({ bookingId, userId: 'user-1', now: inDays(8) })).toBeUndefined()

    await cancel(bookingId, TOTAL)
    expect(await accept(token)).toEqual({ status: 'invalid' })
  })

  test('cancelling and accepting at the same moment ends in one of the two', async () => {
    const { bookingId, sessionId } = await book(8)
    const token = await create(bookingId)

    const [cancelled, accepted] = await Promise.all([cancel(bookingId, TOTAL), accept(token)])

    const saved = await getSaved(bookingId)
    if (cancelled === 'cancelled') {
      expect(accepted).toEqual({ status: 'invalid' })
      expect(saved).toMatchObject({ status: 'cancelled', userId: 'user-1' })
      expect(fake.getRefunded(sessionId)).toBe(TOTAL)
    } else {
      expect(accepted).toMatchObject({ status: 'accepted' })
      expect(saved).toMatchObject({ status: 'confirmed', userId: 'user-2' })
      expect(fake.getRefunded(sessionId)).toBe(0)
    }
  })

  test('refunds the original payment when the friend cancels, and tells the payer', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { bookingId, sessionId } = await book(4)
    await accept(await create(bookingId))
    expect(await db.$count(bookingGuests)).toBe(1)
    expect(await cancel(bookingId, TOTAL / 2)).toBe('closed')

    fake.setDown(true)
    expect(await cancel(bookingId, TOTAL / 2, { userId: 'user-2' })).toBe('cancelled')
    fake.setDown(false)

    // The payer opening their tickets is enough to send it.
    expect(await retryRefunds('user-1')).toEqual({ done: 1, failed: 0 })
    expect(fake.getRefunded(sessionId)).toBe(TOTAL / 2)
    expect((await getTickets('user-1', 'en', now)).sent).toMatchObject([
      { status: 'cancelled', refundSatang: TOTAL / 2 },
    ])
  })

  test('two friends opening the link at once: only one gets it', async () => {
    const { bookingId } = await book(1)
    await db.insert(user).values({
      id: 'user-3',
      name: 'user-3',
      lastName: 'Jaidee',
      email: 'user-3@example.com',
      phone: '0812345678',
      termsAcceptedAt: now,
    })
    const token = await create(bookingId)

    const results = await Promise.all([accept(token), accept(token, { userId: 'user-3' })])

    expect(results.map(({ status }) => status).toSorted()).toEqual(['accepted', 'invalid'])
  })

  test('sent back to the person who paid, it is a normal ticket again', async () => {
    const { bookingId } = await book(1)
    await accept(await create(bookingId))
    await accept(await create(bookingId, { userId: 'user-2' }), { userId: 'user-1' })

    expect(await getBooking(bookingId, 'user-1', 'en', now)).toMatchObject({ isPaidByOther: false })
    expect((await getTickets('user-1', 'en', now)).sent).toHaveLength(0)
  })
})

describe('booking closes two hours before the class', () => {
  const people = 1

  test.each([
    [2 * HOUR + 60_000, 'held', 1],
    [2 * HOUR, 'closed', 0],
  ])('%i ms before, a hold is %s', async (before, status, shown) => {
    await moveRound(new Date(now.getTime() + before))

    expect(await holdSeats({ userId: 'user-1', roundId, people, now })).toMatchObject({ status })
    expect((await getWorkshop('kanom', 'en', { now }))?.rounds).toHaveLength(shown)
    expect(await getUpcomingBeginnerWorkshops('en', { now })).toHaveLength(shown)
  })
})
