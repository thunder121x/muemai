import { randomInt, randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { Client } from 'pg'
import { bookTwoSeats, expectNoProblems, payOnFakeStripe } from './book'
import { signUp } from './sign-up'

// Each house has one teacher, so tests that run at the same time use different houses.
const CLASSES = {
  desktop: { house: 'baan-khram', name: 'Baan Khram', workshop: 'indigo-scarf' },
  phone: { house: 'baan-muay', name: 'Baan Muay', workshop: 'muay-thai-basics' },
}

/** Does what `pnpm houses:owner` does, and moves the booked class so that it just ended. */
async function startTeaching(house: string, teacher: string, student: string) {
  const database = new Client({ connectionString: process.env.E2E_DATABASE_URL })
  await database.connect()
  try {
    await database.query(
      'update houses set owner_id = (select id from "user" where email = $1) where slug = $2',
      [teacher, house],
    )
    await database.query(
      `update workshop_rounds set starts_at = now() - interval '3 hours', ends_at = now() - interval '1 minute'
       where id = (select round_id from bookings where user_id = (select id from "user" where email = $1))`,
      [student],
    )
  } finally {
    await database.end()
  }
}

test('a teacher checks someone in, who then writes a review', async ({ page, browser }, info) => {
  // Two people sign up, one books and pays, and both then use several pages.
  test.slow()
  const { house, name, workshop } = CLASSES[info.project.name as keyof typeof CLASSES]
  const address = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
  await page.context().setExtraHTTPHeaders({ 'x-forwarded-for': address() })
  const student = await bookTwoSeats(page, workshop, 2)
  await payOnFakeStripe(page)
  const booking = page.url()

  const teacherContext = await browser.newContext({
    extraHTTPHeaders: { 'x-forwarded-for': address() },
  })
  const teacher = await teacherContext.newPage()
  const teacherEmail = `${randomUUID()}@example.com`
  await signUp(teacher, teacherEmail)
  expect((await teacher.goto('/en/teach'))?.status()).toBe(404)
  await startTeaching(house, teacherEmail, student)

  await page.goto('/en/tickets')
  await expect(page.getByRole('heading', { name: 'Been there' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Write a review/ })).toHaveCount(0)

  await teacher.goto('/en/tickets')
  await teacher.getByRole('link', { name: `You teach at ${name}` }).click()
  await expectNoProblems(teacher)
  await teacher
    .getByRole('link', { name: /2 of 8 seats booked/ })
    .first()
    .click()
  await expect(teacher.getByRole('meter', { name: '0 of 2 here' })).toBeVisible()
  await teacher.getByRole('button', { name: 'Check in: Fahsai Jaidee' }).click()
  await expect(teacher.getByRole('meter', { name: '1 of 2 here' })).toBeVisible()
  await expectNoProblems(teacher)

  // The list has phone numbers, so nobody else can open it.
  const list = teacher.url()
  expect((await page.goto(list))?.status()).toBe(404)

  // What the QR code opens: the scanned ticket comes first.
  await page.goto(booking.replace('/checkout/', '/tickets/'))
  await expect(page.getByRole('img', { name: 'QR code of this ticket' })).toBeVisible()
  await expectNoProblems(page)
  await teacher.goto(`${list}?booking=${booking.split('/').at(-1)}`)
  await expect(teacher.getByRole('heading', { name: 'Scanned ticket' })).toBeVisible()
  await expectNoProblems(teacher)

  // The color waits for the teacher.
  await page.goto('/en/hand')
  await expect(page.getByRole('img', { name: 'Your hand, still clean' })).toBeVisible()
  await teacher.getByRole('link', { name: 'Finish class' }).click()
  await expect(teacher.getByText(/1 person came/)).toBeVisible()
  await expectNoProblems(teacher)
  await teacher.getByRole('button', { name: 'Give out the color' }).click()
  await expect(teacher).toHaveURL('/en/teach')
  await teacher.getByRole('link', { name: 'Income' }).filter({ visible: true }).click()
  await expect(teacher.getByText('Class by class')).toBeVisible()
  await expect(teacher.getByText('Yours')).toBeVisible()
  for (const colorScheme of ['light', 'dark'] as const) {
    await teacher.emulateMedia({ colorScheme })
    await expectNoProblems(teacher)
  }

  // The class left a stain, which is news only the first time they look.
  await page.goto('/en/hand')
  await expect(page.getByRole('heading', { name: 'You got messy' })).toBeVisible()
  await expect(page.getByRole('img', { name: /^Your hand, with paint on/ })).toBeVisible()
  await expectNoProblems(page)
  await expect(async () => {
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Fahsai’s hand' })).toBeVisible({ timeout: 500 })
  }).toPass()
  await expect(page.getByText('1 of 6 crafts tried')).toBeVisible()

  await page.getByRole('link', { name: /^Write a review/ }).click()
  await page.getByRole('radio', { name: '4 stars' }).check()
  await page.getByRole('button', { name: 'Patient teacher' }).click()
  const words = `Lovely ${randomUUID()}`
  await page.getByLabel('Tell the next person about it').fill(words)
  await page
    .getByLabel('Add a photo of your work')
    .setInputFiles('public/brand/photos/thai-cooking.jpg')
  await page.getByLabel('What’s in photo 1?').fill('My first curry')
  await expectNoProblems(page)
  await page.getByRole('button', { name: 'Send review' }).click()

  await expect(page).toHaveURL(`/en/houses/${house}/reviews`)
  await expect(page.getByText(words)).toBeVisible()
  await expect(page.getByRole('img', { name: 'My first curry' })).toBeVisible()
  await expectNoProblems(page)

  await teacher.goto('/en/teach')
  await teacher.getByRole('link', { name: /^1 new review/ }).click()
  await expect(teacher.getByText(words)).toBeVisible()
  await expectNoProblems(teacher)
  await teacher.getByLabel('Reply to Fahsai').fill('Come back soon')
  await teacher.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(teacher.getByText('Your reply is sent')).toBeVisible()
  await expect(teacher.getByText(words)).toHaveCount(0)
  await expectNoProblems(teacher)
  await page.reload()
  await expect(page.getByText(`${name} replied`)).toBeVisible()
  await expect(page.getByText('Come back soon')).toBeVisible()
  await expectNoProblems(page)
  await page.goto(`/en/houses/${house}`)
  await expect(
    page.getByRole('link', { name: /4.0 from 1 who went/ }).filter({ visible: true }),
  ).toBeVisible()
  await expectNoProblems(page)
  await teacherContext.close()
})
