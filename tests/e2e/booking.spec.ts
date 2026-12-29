import { randomInt, randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { Client } from 'pg'
import { bookTwoSeats, expectNoProblems, payOnFakeStripe } from './book'
import { signUp } from './sign-up'

test.beforeEach(async ({ context }) => {
  const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': address })
})

test('sign up along the way, hold seats, say who is coming, and pay', async ({ page, browser }) => {
  await bookTwoSeats(page, 'kanom-krok')
  const booking = page.url()

  await expect(page.getByRole('heading', { name: 'Who’s coming?' })).toBeVisible()
  await expect(page.getByRole('timer')).toHaveText(/held for 1[45]:\d\d/)
  await expect(page.getByText('฿1,300').filter({ visible: true }).first()).toBeVisible()

  await page.getByRole('button', { name: 'Go to payment' }).click()
  await expect(page.getByText('Please fill this in')).toBeVisible()

  await page.getByLabel('Name', { exact: true }).fill('Nok')
  await page.getByRole('button', { name: 'Go to payment' }).click()
  await expect(page.getByRole('heading', { name: 'Fake Stripe' })).toBeVisible()
  await expect(page.getByText('130000 thb')).toBeVisible()

  // Changing your mind keeps the seats and what you typed.
  await page.getByRole('link', { name: 'Back' }).click()
  await expect(page).toHaveURL(booking)
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Nok')
  await page.getByRole('button', { name: 'Go to payment' }).click()

  await page.getByRole('button', { name: 'Pay', exact: true }).click()
  await expect(page).toHaveURL(booking)
  await expect(page.getByRole('heading', { name: 'You’re in. See you!' })).toBeVisible()
  await expect(page).toHaveTitle(/You’re in/)
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Add to calendar' }).click()
  expect((await download).suggestedFilename()).toBe('muemai.ics')

  // Someone else can't open it.
  const stranger = await browser.newPage()
  await stranger.goto(booking)
  await expect(stranger).toHaveURL(/\/en\/login\?next=/)
  await stranger.getByRole('link', { name: 'Sign up' }).click()
  await stranger.waitForURL(/\/en\/signup/)
  await signUp(stranger, `${randomUUID()}@example.com`)
  await expect(stranger.getByRole('heading', { name: 'We can’t find that page' })).toBeVisible()
  await stranger.close()
})

test('gives the seats back when the time runs out', async ({ page }) => {
  const email = await bookTwoSeats(page, 'thai-cooking-4-dishes')
  const database = new Client({ connectionString: process.env.E2E_DATABASE_URL })
  await database.connect()
  const { rowCount } = await database.query(
    `update bookings set held_until = now() + interval '8 seconds'
     from "user" where "user".id = bookings.user_id and "user".email = $1`,
    [email],
  )
  await database.end()
  expect(rowCount).toBe(1)

  await page.reload()
  await expect(page.getByRole('timer')).toBeVisible()

  // The countdown changes the page by itself.
  await expect(page.getByRole('heading', { name: 'Time’s up' })).toBeVisible({ timeout: 15_000 })
})

for (const [week, colorScheme] of [
  [3, 'light'],
  [4, 'dark'],
] as const) {
  test(`the booking pages have no accessibility problems in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    // Different weeks, so there are still free seats when a test has to run again.
    await bookTwoSeats(page, 'curry-paste', week)
    await expect(page.getByRole('timer')).toBeVisible()
    // The title arrives after the page itself.
    await expect(page).toHaveTitle(/Who’s coming/)

    await expectNoProblems(page)

    await payOnFakeStripe(page)
    await expectNoProblems(page)
  })
}
