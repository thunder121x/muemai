import { and, eq } from 'drizzle-orm'
import Stripe from 'stripe'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { POST } from '@/app/api/stripe/webhook/route'
import { closeDb, db } from '@/db/client'
import {
  bookings,
  houses,
  user,
  walletEntries,
  walletTopUps,
  workshopRounds,
  workshops,
} from '@/db/schema'
import { env } from '@/env'
import { holdSeats } from '@/features/booking/hold'
import { lockRound } from '@/features/booking/seats'
import { getBooking } from '@/features/booking/queries'
import { closeCancelledRounds, finishPayments } from '@/features/payment/close-cancelled-rounds'
import { cancelPayment } from '@/features/payment/cancel-payment'
import { reopenRefund, settlePayment } from '@/features/payment/settle-payment'
import { startPayment } from '@/features/payment/start-payment'
import { retryRefunds } from '@/features/payment/unfinished'
import { cancelRound } from '@/features/teach/rounds/change-rounds'
import { cancelBooking } from '@/features/tickets/cancel-booking'
import { acceptTransfer, createTransfer } from '@/features/tickets/transfer'
import type { TopUpAmount } from '@/features/wallet/amounts'
import { getBalance } from '@/features/wallet/entries'
import { loadTopUp } from '@/features/wallet/load-top-up'
import { payFromWallet } from '@/features/wallet/pay-from-wallet'
import { getWalletEntries } from '@/features/wallet/queries'
import { settleAllTopUps, settleOwnTopUps, settleTopUp } from '@/features/wallet/settle-top-up'
import { startTopUp } from '@/features/wallet/start-top-up'
import { createFakeStripe } from '../fake-stripe/server'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
const PRICE = 65_000

const fake = createFakeStripe()
let now: Date
let roundId: string

const later = (ms: number) => new Date(now.getTime() + ms)

async function clear() {
  await db.delete(walletEntries)
  await db.delete(walletTopUps)
  await db.delete(bookings)
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

const start = (change: Partial<Parameters<typeof startTopUp>[0]> = {}) =>
  startTopUp({
    userId: 'fah',
    email: 'fah@example.com',
    locale: 'en',
    itemName: 'Wallet',
    amountSatang: 150_000,
    now,
    ...change,
  })

const getTopUps = () => db.select().from(walletTopUps).orderBy(walletTopUps.createdAt)
const getEntries = () => db.select().from(walletEntries)

/** Money that is really in the wallet. */
async function fill(amountSatang: TopUpAmount = 150_000, userId = 'fah') {
  expect(await start({ amountSatang, userId })).toMatchObject({ status: 'pay' })
  const topUp = (await getTopUps()).findLast((found) => found.userId === userId)!
  fake.pay(topUp.checkoutSessionId!)
  expect(await settleTopUp(topUp.id)).toBe('added')
  return topUp
}

async function hold(userId = 'fah', people = 2) {
  const held = await holdSeats({ userId, roundId, people, now })
  if (held.status !== 'held') throw new Error(held.status)
  return held.bookingId
}

const get = async (id: string) => (await db.select().from(bookings).where(eq(bookings.id, id)))[0]!

const pay = (bookingId: string, change = {}) =>
  payFromWallet({ bookingId, userId: 'fah', now, ...change })

async function bookFromWallet() {
  await fill()
  const id = await hold()
  expect(await pay(id)).toBe('paid')
  return id
}

async function bookByCard() {
  const id = await hold()
  await startPayment({ bookingId: id, userId: 'fah', locale: 'en', now })
  const sessionId = (await get(id)).checkoutSessionId!
  fake.pay(sessionId)
  await settlePayment(sessionId, now)
  return { id, sessionId }
}

const cancel = (bookingId: string, change: Partial<Parameters<typeof cancelBooking>[0]> = {}) =>
  cancelBooking({ bookingId, userId: 'fah', expectedRefund: 2 * PRICE, now, ...change })

function sendWebhook(session: object) {
  const payload = JSON.stringify({
    id: 'evt_1',
    object: 'event',
    type: 'checkout.session.completed',
    data: { object: session },
  })
  const signature = Stripe.webhooks.generateTestHeaderString({
    payload,
    secret: env.STRIPE_WEBHOOK_SECRET!,
  })
  return POST(
    new Request('http://localhost/api/stripe/webhook', {
      method: 'POST',
      body: payload,
      headers: { 'stripe-signature': signature },
    }),
  )
}

beforeAll(() => fake.listen(Number(new URL(env.STRIPE_API_URL!).port)))

beforeEach(async () => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  fake.reset()
  await clear()
  now = new Date()
  await db.insert(user).values(
    ['teacher', 'fah', 'nok'].map((id) => ({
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
    .values({ slug: 'baan', nameTh: 'บ้าน', nameEn: 'Baan', ownerId: 'teacher', ...place })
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
      priceSatang: PRICE,
      durationMinutes: 180,
      groupSize: 8,
    })
    .returning()
  const [round] = await db
    .insert(workshopRounds)
    .values({
      workshopId: workshop!.id,
      startsAt: later(10 * DAY),
      endsAt: later(10 * DAY + 60 * MINUTE),
      capacity: 8,
    })
    .returning()
  roundId = round!.id
})

afterAll(async () => {
  await clear()
  await closeDb()
  await fake.close()
})

describe('adding money', () => {
  test('counts once it is paid, however often and by whom we hear about it', async () => {
    expect(await start()).toMatchObject({ status: 'pay', url: expect.any(String) })
    const [topUp] = await getTopUps()
    const [{ session, request } = {}] = fake.sessions()
    expect(session).toMatchObject({ amount_total: 150_000, metadata: { topUpId: topUp!.id } })
    expect(Object.fromEntries(request!)).toMatchObject({
      success_url: `${env.BETTER_AUTH_URL}/en/account/wallet/top-up/${topUp!.id}`,
      cancel_url: `${env.BETTER_AUTH_URL}/en/account/wallet`,
    })
    expect(await settleTopUp(topUp!.id)).toBe('open')
    expect(await getBalance('fah')).toBe(0)

    fake.pay(session!.id)
    const answers = await Promise.all([
      sendWebhook(session!),
      settleTopUp(topUp!.id),
      settleTopUp(topUp!.id),
      settleOwnTopUps('fah', now),
    ])
    expect(answers[0].status).toBe(200)
    expect(await getBalance('fah')).toBe(150_000)
    expect(await getEntries()).toHaveLength(1)
    expect(await getBalance('nok')).toBe(0)
  })

  test('an unpaid, unknown or wrongly paid page adds nothing', async () => {
    await start()
    const [topUp] = await getTopUps()
    expect(await settleTopUp(crypto.randomUUID())).toBe('unknown')
    await db.update(walletTopUps).set({ amountSatang: 300_000 })
    fake.pay(topUp!.checkoutSessionId!)
    await expect(settleTopUp(topUp!.id)).rejects.toThrow('another amount')
    expect(await getEntries()).toEqual([])
  })

  test('asks Stripe again later when it could not be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await start()
    const [topUp] = await getTopUps()
    fake.pay(topUp!.checkoutSessionId!)
    fake.setDown(true)
    await settleOwnTopUps('fah', now)
    expect(await loadTopUp(topUp!.id, 'fah')).toMatchObject({ state: 'open' })
    fake.setDown(false)
    await settleOwnTopUps('fah', now)
    expect(await getBalance('fah')).toBe(150_000)
    expect(await loadTopUp(topUp!.id, 'nok')).toBeNull()
  })

  test('has a limit on opening payment pages', async () => {
    for (let count = 0; count < 10; count += 1) await start()
    expect(await start()).toEqual({ status: 'tooMany' })
    expect(await start({ now: later(61 * MINUTE) })).toMatchObject({ status: 'pay' })
  })

  test('keeps the seats of a booking meanwhile, but not again and again', async () => {
    const bookingId = await hold()
    await start({ bookingId })
    const { heldUntil } = await get(bookingId)
    expect(heldUntil.getTime()).toBeGreaterThan(later(30 * MINUTE).getTime())
    await start({ bookingId, now: later(29 * MINUTE) })
    expect((await get(bookingId)).heldUntil).toEqual(later(46 * MINUTE))
    const at = later(45 * MINUTE)
    await startPayment({ bookingId, userId: 'fah', locale: 'en', now: at })
    expect((await get(bookingId)).heldUntil).toEqual(later(46 * MINUTE))

    const [topUp] = await getTopUps()
    expect(await loadTopUp(topUp!.id, 'fah')).toMatchObject({ state: 'open', bookingId })
    expect(await start({ bookingId, userId: 'nok' })).toEqual({ status: 'expired' })
    expect(await start({ bookingId, now: later(DAY) })).toEqual({ status: 'expired' })
  })

  test('finds the paid one behind many that were given up', async () => {
    for (let count = 0; count < 7; count += 1) await start({ now: later(count) })
    const [first, ...others] = await getTopUps()
    fake.pay(others.at(-1)!.checkoutSessionId!)
    await settleOwnTopUps('fah', now)
    expect(await getBalance('fah')).toBe(150_000)

    fake.pay(first!.checkoutSessionId!)
    expect(await settleAllTopUps(now)).toEqual({ failed: 0 })
    expect(await getBalance('fah')).toBe(300_000)
  })

  test('counts as an unpaid payment, so nobody can keep seats all day', async () => {
    for (let count = 0; count < 5; count += 1) {
      const at = later(count * 2 * 60 * MINUTE)
      const held = await holdSeats({ userId: 'fah', roundId, people: 1, now: at })
      if (held.status !== 'held') throw new Error(held.status)
      await start({ bookingId: held.bookingId, now: at })
    }
    expect(
      await holdSeats({ userId: 'fah', roundId, people: 1, now: later(12 * 60 * MINUTE) }),
    ).toEqual({ status: 'tooMany' })
  })
})

describe('paying from the wallet', () => {
  test('takes the saved price and confirms the booking, once', async () => {
    await fill()
    const id = await hold()
    expect(await Promise.all([pay(id), pay(id), pay(id)])).toEqual(['paid', 'paid', 'paid'])

    expect(await getBalance('fah')).toBe(20_000)
    expect(await getEntries()).toHaveLength(2)
    expect(await get(id)).toMatchObject({
      status: 'confirmed',
      isPaidFromWallet: true,
      paidAt: now,
      checkoutSessionId: null,
    })
    expect(await getWalletEntries('fah', 'en')).toMatchObject([
      { kind: expect.any(String) },
      { kind: expect.any(String) },
    ])
  })

  test('needs enough money', async () => {
    await fill(75_000)
    const id = await hold()
    expect(await pay(id)).toBe('short')
    expect(await get(id)).toMatchObject({ status: 'held', paidAt: null })
    expect(await getBalance('fah')).toBe(75_000)
  })

  test('two bookings at the same moment can’t spend the same money', async () => {
    await fill()
    const id = await hold()
    // Can't happen in the app, which allows one hold for each person. The lock must not rely on it.
    const [other] = await db
      .insert(bookings)
      .values({ userId: 'nok', roundId, people: 2, priceSatang: PRICE, heldUntil: later(DAY) })
      .returning()
    await db.execute('drop index bookings_one_hold_per_user')
    try {
      await db.update(bookings).set({ userId: 'fah' }).where(eq(bookings.id, other!.id))
      const results = await Promise.all([pay(id), pay(other!.id)])
      expect(results.toSorted()).toEqual(['paid', 'short'])
      expect(await getBalance('fah')).toBe(20_000)
    } finally {
      await db.delete(walletEntries)
      await db.delete(bookings)
      await db.execute(
        `create unique index bookings_one_hold_per_user on bookings (user_id) where status = 'held'`,
      )
    }
  })

  test('only their own seats, while they are held and the class is on', async () => {
    await fill()
    await fill(300_000, 'nok')
    const id = await hold()
    expect(await pay(id, { userId: 'nok' })).toBe('expired')
    expect(await pay(id, { now: later(16 * MINUTE) })).toBe('expired')
    await db.update(workshopRounds).set({ cancelledAt: now })
    expect(await pay(id)).toBe('expired')
    expect(await getBalance('fah')).toBe(150_000)
  })

  test('closes an open card page first', async () => {
    await fill()
    const id = await hold()
    await startPayment({ bookingId: id, userId: 'fah', locale: 'en', now })
    const sessionId = (await get(id)).checkoutSessionId!
    expect(await pay(id)).toBe('paid')
    expect(fake.sessions().find(({ session }) => session.id === sessionId)?.session.status).toBe(
      'expired',
    )

    // Should a card payment still arrive, all of it goes back.
    fake.pay(sessionId)
    expect(await settlePayment(sessionId, now)).toBe('refunded')
    expect(fake.getRefunded(sessionId)).toBe(2 * PRICE)
    expect(await get(id)).toMatchObject({ status: 'confirmed', refundedAt: null })
  })

  test.each(['paying', 'adding money'])('%s can’t take seats back that ran out', async (way) => {
    await fill()
    const id = await hold()
    await db
      .update(bookings)
      .set({ heldUntil: new Date(Date.now() + 200) })
      .where(eq(bookings.id, id))
    const answer = await db.transaction(async (tx) => {
      await lockRound(tx, roundId)
      const request =
        way === 'paying'
          ? payFromWallet({ bookingId: id, userId: 'fah' })
          : start({ bookingId: id, now: undefined }).then(({ status }) => status)
      // It started in time, but someone else gets the seats while it waits.
      await new Promise((resolve) => setTimeout(resolve, 400))
      await tx.insert(bookings).values({
        userId: 'nok',
        roundId,
        people: 8,
        priceSatang: PRICE,
        status: 'confirmed',
        heldUntil: now,
      })
      return { request }
    })
    expect(await answer.request).toBe('expired')
    expect(await getBalance('fah')).toBe(150_000)
  })

  test('a card page that is not needed or has closed does not block paying by card', async () => {
    const id = await hold()
    const byCard = (at = now) =>
      startPayment({ bookingId: id, userId: 'fah', locale: 'en', now: at })
    await byCard()
    const first = (await get(id)).checkoutSessionId!
    // Without enough money, the open page stays open.
    expect(await pay(id)).toBe('short')
    expect(await byCard()).toMatchObject({ status: 'pay' })
    expect((await get(id)).checkoutSessionId).toBe(first)

    await cancelPayment(first)
    expect(await byCard()).toMatchObject({ status: 'pay' })
    const second = (await get(id)).checkoutSessionId!
    expect(second).not.toBe(first)
    fake.pay(second)
    expect(await settlePayment(second, now)).toBe('confirmed')
  })

  test('paying while the teacher cancels never keeps the money', async () => {
    await fill()
    const id = await hold()
    await Promise.all([
      pay(id),
      cancelRound({ userId: 'teacher', roundId, reason: 'Ill', now }).then(() =>
        closeCancelledRounds({ roundId }),
      ),
    ])
    await closeCancelledRounds({ roundId })
    expect(await getBalance('fah')).toBe(150_000)
    expect((await get(id)).status).not.toBe('confirmed')
  })

  test('does not take money when the card was just charged, or Stripe can’t say', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await fill()
    const id = await hold()
    await startPayment({ bookingId: id, userId: 'fah', locale: 'en', now })
    fake.setDown(true)
    await expect(pay(id)).rejects.toThrow()
    fake.setDown(false)
    fake.pay((await get(id)).checkoutSessionId!)
    expect(await pay(id)).toBe('paid')
    expect(await get(id)).toMatchObject({ status: 'confirmed', isPaidFromWallet: false })
    expect(await getBalance('fah')).toBe(150_000)
  })
})

describe('refunds', () => {
  test('go back to the wallet it was paid from, once', async () => {
    const id = await bookFromWallet()
    const results = await Promise.all([cancel(id), cancel(id)])
    expect(results.toSorted()).toEqual(['cancelled', 'closed'])
    expect(await getBalance('fah')).toBe(150_000)
    expect(await getBooking(id, 'fah', 'en', now)).toMatchObject({ isRefundToWallet: true })
    await retryRefunds()
    expect(await getBalance('fah')).toBe(150_000)
    expect(fake.countRefunds()).toBe(0)
  })

  test('half of it when it is late, and nothing leaves no entry', async () => {
    const id = await bookFromWallet()
    expect(await cancel(id, { expectedRefund: PRICE, now: later(5 * DAY) })).toBe('cancelled')
    expect(await getBalance('fah')).toBe(20_000 + PRICE)

    const next = await hold('fah', 1)
    await pay(next)
    expect(await cancel(next, { expectedRefund: 0, now: later(9 * DAY) })).toBe('cancelled')
    expect(await getEntries()).toHaveLength(4)
    expect(await get(next)).toMatchObject({ isRefundToWallet: false, refundSatang: 0 })
  })

  test('someone who paid by card can choose the wallet, and then gets it only there', async () => {
    const { id, sessionId } = await bookByCard()
    expect(await cancel(id, { toWallet: true })).toBe('cancelled')
    expect(await getBalance('fah')).toBe(2 * PRICE)

    await reopenRefund(`pi_${sessionId}`)
    await db.update(bookings).set({ refundedAt: null }).where(eq(bookings.id, id))
    expect(await settlePayment(sessionId, now)).toBe('refunded')
    await retryRefunds()
    expect(fake.countRefunds()).toBe(0)
  })

  test('of a card payment go to the card by default', async () => {
    const { id, sessionId } = await bookByCard()
    expect(await cancel(id)).toBe('cancelled')
    expect(fake.getRefunded(sessionId)).toBe(2 * PRICE)
    expect(await getBalance('fah')).toBe(0)
  })

  test.each(['wallet', 'card'])('of a sent ticket go to who paid, by %s', async (way) => {
    const { id, sessionId } =
      way === 'wallet' ? { id: await bookFromWallet(), sessionId: '' } : await bookByCard()
    const token = (await createTransfer({ bookingId: id, userId: 'fah', now }))!
    await acceptTransfer({ token, userId: 'nok', now })
    // The friend can't send someone else's money to a wallet.
    expect(await cancel(id, { userId: 'nok', toWallet: true })).toBe('cancelled')
    expect(await getBalance('nok')).toBe(0)
    expect(await getBalance('fah')).toBe(way === 'wallet' ? 150_000 : 0)
    if (way === 'card') expect(fake.getRefunded(sessionId)).toBe(2 * PRICE)
  })

  test('all of it when the teacher cancels, however late and however often we check', async () => {
    const id = await bookFromWallet()
    await cancelRound({ userId: 'teacher', roundId, reason: 'Ill', now: later(9 * DAY) })
    await finishPayments(await closeCancelledRounds({ roundId }))
    await closeCancelledRounds({ roundId })
    await retryRefunds()
    expect(await getBalance('fah')).toBe(150_000)
    expect(await get(id)).toMatchObject({ status: 'cancelled', isRefundToWallet: true })
    expect(fake.countRefunds()).toBe(0)
  })

  test('the database refuses a second refund or payment for one booking', async () => {
    const id = await bookFromWallet()
    await cancel(id)
    for (const kind of ['refund', 'payment'] as const) {
      const [entry] = await db
        .select()
        .from(walletEntries)
        .where(and(eq(walletEntries.bookingId, id), eq(walletEntries.kind, kind)))
      const copy = { ...entry!, id: crypto.randomUUID() }
      await expect(db.insert(walletEntries).values(copy)).rejects.toThrow()
    }
  })
})
