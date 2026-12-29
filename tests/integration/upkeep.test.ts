import { eq } from 'drizzle-orm'
import { afterAll, beforeEach, expect, test, vi } from 'vitest'
import { GET } from '@/app/api/cron/daily/route'
import { closeDb, db } from '@/db/client'
import { DEMO_HOUSES, DEMO_WORKSHOPS } from '@/db/demo-data'
import { addDemoRounds } from '@/db/demo-rounds'
import { addMissingDemo } from '@/db/demo-missing'
import { houses, user, workshopRounds, workshops } from '@/db/schema'
import { runDaily } from '@/features/upkeep/run-daily'

const mocks = vi.hoisted(() => ({
  env: { CRON_SECRET: undefined as string | undefined },
  retryRefunds: vi.fn(),
  settleAllTopUps: vi.fn(),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/env', async (load) => {
  const { env } = await load<typeof import('@/env')>()
  return { env: Object.assign(mocks.env, env, { CRON_SECRET: undefined }) }
})
vi.mock('@/features/payment/unfinished', () => ({ retryRefunds: mocks.retryRefunds }))
vi.mock('@/features/wallet/settle-top-up', () => ({ settleAllTopUps: mocks.settleAllTopUps }))

const SECRET = 'a-secret-only-for-this-test'
const WEEK = 7 * 24 * 60 * 60_000
const call = (authorization?: string) =>
  GET(
    new Request(
      'http://localhost/api/cron/daily',
      authorization ? { headers: { authorization } } : {},
    ),
  )

async function clear() {
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(user)
}

async function addDemo(ownerId?: string) {
  const { firstRound, houseSlug, ...workshop } = DEMO_WORKSHOPS[0]
  const house = DEMO_HOUSES.find(({ slug }) => slug === houseSlug)!
  const [saved] = await db
    .insert(houses)
    .values({ ...house, ownerId })
    .returning()
  await db.insert(workshops).values({
    ...workshop,
    houseId: saved!.id,
    durationMinutes: firstRound.durationHours * 60,
    groupSize: 8,
    includedTh: [...workshop.includedTh],
    includedEn: [...workshop.includedEn],
  })
}

beforeEach(async () => {
  vi.resetAllMocks()
  mocks.env.CRON_SECRET = SECRET
  mocks.retryRefunds.mockResolvedValue({ done: 0, failed: 0 })
  mocks.settleAllTopUps.mockResolvedValue({ failed: 0 })
  await clear()
})

afterAll(async () => {
  await clear()
  await closeDb()
})

test('only runs for the caller that knows the secret', async () => {
  for (const header of [undefined, 'Bearer ', 'Bearer undefined', `Bearer ${SECRET}x`, SECRET]) {
    expect((await call(header)).status).toBe(401)
  }
  mocks.env.CRON_SECRET = undefined
  expect((await call('Bearer undefined')).status).toBe(503)
  expect(mocks.retryRefunds).not.toHaveBeenCalled()

  mocks.env.CRON_SECRET = SECRET
  expect((await call(`Bearer ${SECRET}`)).status).toBe(200)
  expect(mocks.retryRefunds).toHaveBeenCalledOnce()
})

test('one job that fails does not stop the others, and is reported', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.retryRefunds.mockRejectedValue(new Error('down'))
  await addDemo()
  expect(await runDaily()).toEqual(['refunds'])
  expect(await db.$count(workshopRounds)).toBeGreaterThan(0)
  expect((await call(`Bearer ${SECRET}`)).status).toBe(500)
})

test('the sample classes get new weeks, once', async () => {
  await addDemo()
  const now = new Date()
  const first = await addDemoRounds(now)
  expect(first).toBeGreaterThan(0)
  expect(await addDemoRounds(now)).toBe(0)
  // A cancelled date is not opened again.
  await db.update(workshopRounds).set({ cancelledAt: now })
  expect(await addDemoRounds(now)).toBe(0)

  expect(await addDemoRounds(new Date(now.getTime() + WEEK))).toBe(1)
  expect(await db.$count(workshopRounds)).toBe(first + 1)
})

test('adds the sample classes that are missing, and changes nothing that is there', async () => {
  await addDemo()
  const { slug } = DEMO_WORKSHOPS[0]
  await db.update(workshops).set({ titleTh: 'ชื่อที่ครูแก้เอง' }).where(eq(workshops.slug, slug))

  expect(await addMissingDemo()).toBe(DEMO_WORKSHOPS.length - 1)
  expect(await db.$count(workshops)).toBe(DEMO_WORKSHOPS.length)
  expect(await db.$count(houses)).toBe(DEMO_HOUSES.length)
  const [kept] = await db.select().from(workshops).where(eq(workshops.slug, slug))
  expect(kept?.titleTh).toBe('ชื่อที่ครูแก้เอง')

  const rounds = await db.$count(workshopRounds)
  expect(rounds).toBeGreaterThan(DEMO_WORKSHOPS.length)
  expect(await addMissingDemo()).toBe(0)
  expect(await db.$count(workshopRounds)).toBe(rounds)
})

test('a house with a teacher is left alone', async () => {
  await db.insert(user).values({
    id: 't',
    name: 'T',
    lastName: 'T',
    email: 't@example.com',
    phone: '0812345678',
    termsAcceptedAt: new Date(),
  })
  await addDemo('t')
  expect(await addDemoRounds()).toBe(0)

  await db.delete(workshops)
  const others = DEMO_WORKSHOPS.filter(({ houseSlug }) => houseSlug !== DEMO_WORKSHOPS[0].houseSlug)
  expect(await addMissingDemo()).toBe(others.length)
})
