import { randomInt, randomUUID } from 'node:crypto'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { Client } from 'pg'
import { signUp } from './sign-up'

test.beforeEach(async ({ context }) => {
  const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': address })
})

/** From the workshop page, through signing up, to the booking page. */
async function holdTwoSeats(page: Page, workshop: string) {
  const email = `${randomUUID()}@example.com`
  await page.goto(`/en/workshops/${workshop}`)
  await page.getByRole('button', { name: 'Add a person' }).click()
  await page.getByRole('button', { name: 'Get hands-on' }).click()
  await page.getByRole('link', { name: 'Sign up' }).click()
  await page.waitForURL(/\/en\/signup/)
  await signUp(page, email)

  await expect(page).toHaveURL(new RegExp(`/en/workshops/${workshop}\\?round=`))
  await expect(page.getByRole('status')).toHaveText('2')
  await page.getByRole('button', { name: 'Get hands-on' }).click()
  await expect(page).toHaveURL(/\/en\/checkout\/[0-9a-f-]{36}$/)
  return email
}

test('sign up along the way, hold seats, say who is coming, and pay', async ({ page, browser }) => {
  await holdTwoSeats(page, 'kanom-krok')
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

  await page.getByRole('button', { name: 'Pay' }).click()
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

async function expectNoProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([])
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
}

test('gives the seats back when the time runs out', async ({ page }) => {
  const email = await holdTwoSeats(page, 'thai-cooking-4-dishes')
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

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the booking pages have no accessibility problems in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await holdTwoSeats(page, 'curry-paste')
    await expect(page.getByRole('timer')).toBeVisible()
    // The title arrives after the page itself.
    await expect(page).toHaveTitle(/Who’s coming/)

    await expectNoProblems(page)

    await page.getByLabel('Name', { exact: true }).fill('Nok')
    await page.getByRole('button', { name: 'Go to payment' }).click()
    await page.getByRole('button', { name: 'Pay' }).click()
    await expect(page).toHaveTitle(/You’re in/)
    await expectNoProblems(page)
  })
}
