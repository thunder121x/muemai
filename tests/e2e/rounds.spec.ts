import { randomInt, randomUUID } from 'node:crypto'
import { expect, test, type Browser } from '@playwright/test'
import { Client } from 'pg'
import { expectNoProblems, payOnFakeStripe } from './book'
import { signUp } from './sign-up'

// Not the houses of the other teacher tests, because a house has one teacher.
const CLASSES = {
  desktop: { house: 'baan-prik-kaeng', workshop: 'curry-paste' },
  phone: { house: 'baan-kanom', workshop: 'kanom-krok' },
}

async function query(text: string, values: unknown[]) {
  const database = new Client({ connectionString: process.env.E2E_DATABASE_URL })
  await database.connect()
  try {
    return await database.query<{ id: string }>(text, values)
  } finally {
    await database.end()
  }
}

/** Someone new, in their own browser. */
async function join(browser: Browser) {
  const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': address } })
  const page = await context.newPage()
  const email = `${randomUUID()}@example.com`
  await signUp(page, email)
  return { page, email }
}

test('a teacher opens a date, then cancels it, and the learner sees why', async ({
  browser,
}, info) => {
  // Two people sign up, one pays, and both then use several pages.
  test.slow()
  const { house, workshop } = CLASSES[info.project.name as keyof typeof CLASSES]
  const [{ page: teacher, email }, { page: learner }] = await Promise.all([
    join(browser),
    join(browser),
  ])
  await query(
    'update houses set owner_id = (select id from "user" where email = $1) where slug = $2',
    [email, house],
  )

  // Far away, so it never gets between the dates that other tests pick.
  const day = new Date(Date.now() + randomInt(100, 360) * 86_400_000).toISOString().slice(0, 10)
  await teacher.goto('/en/teach')
  await expectNoProblems(teacher)
  await teacher.getByRole('link', { name: 'Dates' }).filter({ visible: true }).click()
  await teacher.getByLabel('Or pick another day').fill(day)
  await teacher.getByLabel('Starts at').fill('18:30')
  await teacher.getByLabel('How many people?').fill('2')
  await teacher.getByRole('button', { name: 'Open this date' }).click()
  await expect(teacher.getByText('The date is open')).toBeVisible()
  await expectNoProblems(teacher)
  await teacher.getByRole('button', { name: 'Open this date' }).click()
  await expect(teacher.getByText(/^You have another class at this time/)).toBeVisible()

  const { rows } = await query(
    'select r.id from workshop_rounds r join workshops w on w.id = r.workshop_id where w.slug = $1 and r.starts_at = $2 and r.cancelled_at is null',
    [workshop, `${day}T18:30:00+07:00`],
  )
  const roundId = rows[0]!.id
  await learner.goto(`/en/workshops/${workshop}?round=${roundId}&people=2`)
  await learner.getByRole('button', { name: 'Get hands-on' }).click()
  await payOnFakeStripe(learner)
  const booking = learner.url()

  await teacher.goto(`/en/teach/rounds/${roundId}/cancel`)
  await expect(teacher.getByText(/2 people have booked/)).toBeVisible()
  await teacher.getByLabel('Tell them why').fill('The stove broke')
  await teacher.emulateMedia({ colorScheme: 'dark' })
  await expectNoProblems(teacher)
  await teacher.getByRole('button', { name: 'Cancel and refund' }).click()
  await expect(teacher).toHaveURL('/en/teach/rounds')
  await expectNoProblems(teacher)

  await learner.goto('/en/tickets')
  await expect(learner.getByText('Cancelled by the teacher')).toBeVisible()
  await expect(learner.getByText(/The stove broke/)).toBeVisible()
  await expect(learner.getByText(/^You get all of it back/)).toBeVisible()
  await expectNoProblems(learner)
  await learner.goto(booking)
  await expect(learner.getByRole('heading', { name: 'Cancelled by the teacher' })).toBeVisible()
  await expect(learner.getByText(/The stove broke/)).toBeVisible()
  await expectNoProblems(learner)
  expect((await learner.goto(`/en/teach/rounds/${roundId}/cancel`))?.status()).toBe(404)
})
