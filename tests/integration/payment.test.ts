import { eq } from 'drizzle-orm'
import Stripe from 'stripe'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { GET as getCalendar } from '@/app/[locale]/checkout/[id]/calendar/route'
import { POST } from '@/app/api/stripe/webhook/route'
import { closeDb, db } from '@/db/client'
import { bookingGuests, bookings, houses, user, workshopRounds, workshops } from '@/db/schema'
import { env } from '@/env'
import { saveGuests } from '@/features/booking/guests'
import { holdSeats } from '@/features/booking/hold'
import { cancelPayment } from '@/features/payment/cancel-payment'
import { loadBooking } from '@/features/payment/load-booking'
import { settlePayment } from '@/features/payment/settle-payment'
import { startPayment } from '@/features/payment/start-payment'
import { retryRefunds, settleOwnPayment } from '@/features/payment/unfinished'
import { createFakeStripe } from '../fake-stripe/server'

const mocks = vi.hoisted(() => ({ getSession: vi.fn() }))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/features/auth/session', () => ({ getSession: mocks.getSession }))

const CAPACITY = 8
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

const fake = createFakeStripe()
/** Real time, because Stripe compares the end of a payment with its own clock. */
let now: Date
let saturday: string
let sunday: string

const minutesLater = (minutes: number) => new Date(now.getTime() + minutes * MINUTE)

async function clear() {
  await db.delete(bookings)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

async function hold(userId: string, people: number, change = {}) {
  const result = await holdSeats({ userId, roundId: saturday, people, now, ...change })
  if (result.status !== 'held') throw new Error(`Expected a hold, got ${result.status}`)
  return result
}

const start = (bookingId: string, change = {}) =>
  startPayment({ bookingId, userId: 'user-1', locale: 'en', now, ...change })

const getSaved = async (id: string) =>
  (await db.select().from(bookings).where(eq(bookings.id, id)))[0]!

/** A hold whose payment page is open. */
async function holdAndStart(people = 2) {
  const { bookingId } = await hold('user-1', people)
  await start(bookingId)
  const sessionId = (await getSaved(bookingId)).checkoutSessionId!
  return { bookingId, sessionId }
}

beforeAll(() => fake.listen(Number(new URL(env.STRIPE_API_URL!).port)))

beforeEach(async () => {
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
      priceSatang: 65_000,
      durationMinutes: 180,
      groupSize: 8,
    })
    .returning()
  const rounds = await db
    .insert(workshopRounds)
    .values(
      [7, 8].map((days) => ({
        workshopId: workshop!.id,
        startsAt: new Date(now.getTime() + days * DAY),
        endsAt: new Date(now.getTime() + days * DAY + 60 * MINUTE),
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
  await fake.close()
})

describe('starting a payment', () => {
  test('asks Stripe for the saved price, in baht, in the visitor’s language', async () => {
    const { bookingId } = await hold('user-1', 2)

    expect(await start(bookingId)).toMatchObject({ status: 'pay', url: expect.any(String) })

    const [{ request, session } = {}] = fake.sessions()
    expect(session).toMatchObject({ amount_total: 130_000, currency: 'thb' })
    expect(Object.fromEntries(request!)).toMatchObject({
      mode: 'payment',
      locale: 'en',
      'metadata[bookingId]': bookingId,
      'line_items[0][price_data][product_data][name]': 'Kanom',
      success_url: `${env.BETTER_AUTH_URL}/en/checkout/${bookingId}`,
      cancel_url: `${env.BETTER_AUTH_URL}/en/checkout/${bookingId}`,
    })
  })

  test('returns to the Thai page without a language in the address', async () => {
    const { bookingId } = await hold('user-1', 1)
    await start(bookingId, { locale: 'th' })

    expect(fake.sessions()[0]!.request.get('success_url')).toBe(
      `${env.BETTER_AUTH_URL}/checkout/${bookingId}`,
    )
  })

  test('keeps the seats exactly as long as the payment page is open, once', async () => {
    const { bookingId } = await hold('user-1', CAPACITY)
    const first = await start(bookingId)
    const { heldUntil } = await getSaved(bookingId)
    expect(heldUntil.getTime()).toBe(fake.sessions()[0]!.session.expires_at * 1000)

    expect(await start(bookingId, { now: minutesLater(10) })).toEqual(first)
    expect((await getSaved(bookingId)).heldUntil).toEqual(heldUntil)
    expect(fake.sessions()).toHaveLength(1)
    expect(
      await holdSeats({ userId: 'user-2', roundId: saturday, people: 1, now: minutesLater(20) }),
    ).toMatchObject({ status: 'full' })
  })

  test('pressing twice at once leaves one payment page open', async () => {
    const { bookingId } = await hold('user-1', 1)

    const [first, second] = await Promise.all([start(bookingId), start(bookingId)])

    expect(first).toMatchObject({ status: 'pay' })
    expect(second).toEqual(first)
    expect(fake.sessions().filter(({ session }) => session.status === 'open')).toHaveLength(1)
  })

  test('refuses a hold that ran out and someone else’s booking', async () => {
    const { bookingId } = await hold('user-1', 1)

    expect(await start(bookingId, { now: minutesLater(15) })).toEqual({ status: 'expired' })
    expect(await start(bookingId, { userId: 'user-2' })).toEqual({ status: 'expired' })
    expect(fake.sessions()).toHaveLength(0)
  })

  test('refuses a class that has started', async () => {
    const { bookingId } = await hold('user-1', 1)
    await db.update(workshopRounds).set({ startsAt: now }).where(eq(workshopRounds.id, saturday))

    expect(await start(bookingId)).toEqual({ status: 'expired' })
  })

  test('never sends someone to pay for a booking they replaced', async () => {
    const { bookingId } = await holdAndStart(2)
    await hold('user-1', 3)

    expect(await start(bookingId)).toEqual({ status: 'expired' })
  })

  test('stops someone who keeps opening payment pages without paying', async () => {
    const hours = (count: number) => ({ now: minutesLater(count * 60) })
    for (const count of [0, 1, 2, 3, 4]) {
      const { bookingId } = await hold('user-1', 1, hours(count))
      await db
        .update(bookings)
        .set({ checkoutSessionId: `cs_${count}` })
        .where(eq(bookings.id, bookingId))
    }
    const again = (count: number) =>
      holdSeats({ userId: 'user-1', roundId: saturday, people: 1, ...hours(count) })

    expect(await again(5)).toEqual({ status: 'tooMany' })
    expect(await again(24)).toMatchObject({ status: 'held' })
  })

  test('finds out that it was already paid instead of asking again', async () => {
    const { bookingId, sessionId } = await holdAndStart()
    fake.pay(sessionId)

    expect(await start(bookingId)).toEqual({ status: 'paid' })
    expect(await start(bookingId)).toEqual({ status: 'paid' })
    expect(await getSaved(bookingId)).toMatchObject({ status: 'confirmed' })
  })
})

describe('changing the choice after the payment page opened', () => {
  test('the same choice again keeps the booking', async () => {
    const { bookingId } = await holdAndStart(2)

    expect(await hold('user-1', 2)).toEqual({ status: 'held', bookingId })
  })

  test('another choice makes a new booking and closes the old payment page', async () => {
    const { bookingId, sessionId } = await holdAndStart(2)

    const next = await hold('user-1', 3, { roundId: sunday })
    expect(next).toMatchObject({ replacedSessionId: sessionId })
    expect(next.bookingId).not.toBe(bookingId)
    expect(await getSaved(bookingId)).toMatchObject({ status: 'released' })

    await cancelPayment(sessionId)
    expect(fake.sessions()[0]!.session.status).toBe('expired')
  })

  test('money for the old choice is given back', async () => {
    const { bookingId, sessionId } = await holdAndStart(2)
    await hold('user-1', 3)
    fake.pay(sessionId)

    // Too late to close it, which must not stop anything.
    await cancelPayment(sessionId)
    expect(await settlePayment(sessionId)).toBe('refunded')
    expect(fake.getRefunded(sessionId)).toBe(130_000)
    expect((await getSaved(bookingId)).refundedAt).toBeInstanceOf(Date)
  })
})

describe('settling a payment', () => {
  test('confirms the booking once, however often it is called', async () => {
    const { bookingId, sessionId } = await holdAndStart()
    expect(await settlePayment(sessionId)).toBe('unpaid')
    fake.pay(sessionId)

    const outcomes = await Promise.all([1, 2, 3].map(() => settlePayment(sessionId)))

    expect(outcomes).toEqual(['confirmed', 'confirmed', 'confirmed'])
    expect(fake.countRefunds()).toBe(0)
    expect(await getSaved(bookingId)).toMatchObject({
      status: 'confirmed',
      paymentIntentId: `pi_${sessionId}`,
      paidAt: expect.any(Date),
    })
  })

  test('still confirms a late payment when the seats are free', async () => {
    const { sessionId } = await holdAndStart()
    fake.pay(sessionId)

    expect(await settlePayment(sessionId, minutesLater(60))).toBe('confirmed')
  })

  test('gives the money back when someone else got the seats, and forgets the guests', async () => {
    const { bookingId, sessionId } = await holdAndStart(2)
    const guests = [{ name: 'Nok', phone: undefined }]
    await saveGuests({ bookingId, userId: 'user-1', guests, note: 'No nuts', now })
    fake.pay(sessionId)
    await hold('user-2', CAPACITY, { now: minutesLater(40) })

    const settle = () => settlePayment(sessionId, minutesLater(41))
    expect(await Promise.all([settle(), settle()])).toEqual(['refunded', 'refunded'])
    expect(await settle()).toBe('refunded')

    expect(fake.getRefunded(sessionId)).toBe(130_000)
    expect(await getSaved(bookingId)).toMatchObject({ status: 'released', noteToTeacher: null })
    expect(await db.$count(bookingGuests)).toBe(0)
  })

  test('still owes a refund that failed, and sends it on the next try', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { bookingId, sessionId } = await holdAndStart(2)
    await hold('user-1', 3)
    fake.pay(sessionId)
    fake.setRefundStatus('unreachable')

    // The page knows about the payment even though the refund did not go through.
    const page = await loadBooking(bookingId, 'user-1', 'en')
    expect(page).toMatchObject({ paidAt: expect.any(Date), refundedAt: null })
    expect(await retryRefunds()).toEqual({ done: 0, failed: 1 })
    expect(JSON.stringify(log.mock.calls)).toContain(bookingId)

    fake.setRefundStatus('succeeded')
    expect(await retryRefunds()).toEqual({ done: 1, failed: 0 })
    expect(await retryRefunds()).toEqual({ done: 0, failed: 0 })
    expect((await getSaved(bookingId)).refundedAt).toBeInstanceOf(Date)
    expect(fake.getRefunded(sessionId)).toBe(130_000)
  })

  test('accepts that Stripe already sent the refund', async () => {
    const { bookingId, sessionId } = await holdAndStart(2)
    await hold('user-1', 3)
    fake.pay(sessionId)
    await settlePayment(sessionId)
    // As if the app stopped before it could save that.
    await db.update(bookings).set({ refundedAt: null }).where(eq(bookings.id, bookingId))

    expect(await settlePayment(sessionId)).toBe('refunded')
    expect(fake.countRefunds()).toBe(1)
  })

  test('finds a payment before the person books again', async () => {
    const { bookingId, sessionId } = await holdAndStart()
    expect(await settleOwnPayment('user-1')).toBeUndefined()
    fake.pay(sessionId)

    expect(await settleOwnPayment('user-1')).toBe(bookingId)
    expect(await settleOwnPayment('user-2')).toBeUndefined()
  })

  test('does not count a refund that Stripe could not make', async () => {
    const { bookingId, sessionId } = await holdAndStart(2)
    await hold('user-1', 3)
    fake.pay(sessionId)
    fake.setRefundStatus('failed')

    await expect(settlePayment(sessionId)).rejects.toThrow('refund')
    expect((await getSaved(bookingId)).refundedAt).toBeNull()
  })

  test('never touches a payment that belongs to something else', async () => {
    const { bookingId, sessionId } = await holdAndStart()
    fake.pay(sessionId)
    await db.delete(bookings).where(eq(bookings.id, bookingId))

    expect(await settlePayment(sessionId)).toBe('unknown')
    expect(fake.countRefunds()).toBe(0)
  })
})

describe('the page after paying', () => {
  test('is up to date even when the webhook has not arrived', async () => {
    const { bookingId, sessionId } = await holdAndStart()
    expect(await loadBooking(bookingId, 'user-1', 'en')).toMatchObject({ isHeld: true })
    fake.pay(sessionId)

    expect(await loadBooking(bookingId, 'user-1', 'en')).toMatchObject({ status: 'confirmed' })
  })

  test('stops asking Stripe about a payment page that closed long ago', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { bookingId } = await holdAndStart()
    await db.update(bookings).set({ heldUntil: minutesLater(-25 * 60) })
    fake.setDown(true)
    log.mockClear()

    expect(await loadBooking(bookingId, 'user-1', 'en')).toMatchObject({ isHeld: false })
    expect(log).not.toHaveBeenCalled()
  })

  test('still opens when Stripe is unreachable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { bookingId } = await holdAndStart()
    fake.setDown(true)

    expect(await loadBooking(bookingId, 'user-1', 'en')).toMatchObject({ isHeld: true })
  })
})

describe('the calendar file', () => {
  const open = (id: string, userId?: string) => {
    mocks.getSession.mockResolvedValue(userId ? { user: { id: userId } } : null)
    return getCalendar(new Request('http://localhost'), {
      params: Promise.resolve({ locale: 'en', id }),
    })
  }

  test('is only for the person who booked, once it is confirmed', async () => {
    const { bookingId, sessionId } = await holdAndStart()
    expect((await open(bookingId, 'user-1')).status).toBe(404)
    fake.pay(sessionId)
    await settlePayment(sessionId)

    const file = await open(bookingId, 'user-1')
    expect(file.headers.get('content-type')).toContain('text/calendar')
    expect(await file.text()).toContain('SUMMARY:Kanom')
    expect((await open(bookingId, 'user-2')).status).toBe(404)
    expect((await open(bookingId)).status).toBe(404)
    expect((await open('nope', 'user-1')).status).toBe(404)
  })
})

describe('the webhook', () => {
  const send = (type: string, id: string, secret = env.STRIPE_WEBHOOK_SECRET!) => {
    const payload = JSON.stringify({
      id: 'evt_1',
      object: 'event',
      type,
      data: { object: { id, payment_intent: id.replace('re_', '') } },
    })
    const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret })
    return POST(
      new Request('http://localhost/api/stripe/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': signature },
        body: payload,
      }),
    )
  }

  test('confirms the booking when the visitor never comes back', async () => {
    const { bookingId, sessionId } = await holdAndStart()
    fake.pay(sessionId)

    expect((await send('checkout.session.completed', sessionId)).status).toBe(200)
    expect(await getSaved(bookingId)).toMatchObject({ status: 'confirmed' })
  })

  test('refuses a message that Stripe did not sign', async () => {
    const { bookingId, sessionId } = await holdAndStart()
    fake.pay(sessionId)

    const forged = await send('checkout.session.completed', sessionId, 'whsec_guess')
    const unsigned = await POST(new Request('http://localhost', { method: 'POST', body: '{}' }))

    expect([forged.status, unsigned.status]).toEqual([400, 400])
    expect(await getSaved(bookingId)).toMatchObject({ status: 'held' })
  })

  test('owes the money again when the bank turns a refund down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { bookingId, sessionId } = await holdAndStart(2)
    await hold('user-1', 3)
    fake.pay(sessionId)
    await settlePayment(sessionId)

    expect((await send('refund.failed', `re_pi_${sessionId}`)).status).toBe(200)
    expect((await getSaved(bookingId)).refundedAt).toBeNull()
  })

  test('ignores other events', async () => {
    expect((await send('customer.created', 'cs_test_x')).status).toBe(200)
  })

  test('asks Stripe to send it again after a failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { sessionId } = await holdAndStart()
    fake.setDown(true)

    expect((await send('checkout.session.completed', sessionId)).status).toBe(500)
  })
})
