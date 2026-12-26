import { randomInt, randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { Client } from 'pg'

// Attempts are limited per visitor address, so each test acts as its own visitor.
test.beforeEach(async ({ context }) => {
  const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': address })
})

async function signUp(page: Page, email: string, password: string) {
  await page.goto('/en/signup')
  await page.getByLabel('First name').fill('Fahsai')
  await page.getByLabel('Last name').fill('Jaidee')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Phone').fill('081 234 5678')
  await page.getByLabel('Password').fill(password)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Sign up' }).click()

  await expect(page).toHaveURL('/en')
}

test('sign up, log out, then log back in', async ({ page }) => {
  const email = `${randomUUID()}@example.com`
  const password = 'correct-horse'
  const logOut = page.getByRole('button', { name: 'Log out' })

  await signUp(page, email, password)
  await logOut.click()
  await expect(logOut).toBeHidden()

  await page.goto('/en/login?next=/tickets')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()

  await expect(page).toHaveURL('/en/tickets')
  await expect(logOut).toBeVisible()

  await page.goto('/en/login')
  await expect(page).toHaveURL('/en')
})

test('explains a wrong password, then limits repeated tries', async ({ page }) => {
  await page.goto('/login?next=https://evil.example')
  await page.getByLabel('อีเมล').fill('nobody@example.com')
  await page.getByLabel('รหัสผ่าน').fill('wrong-password')
  const submit = page.getByRole('main').getByRole('button', { name: 'เข้าสู่ระบบ' })

  await submit.click()
  await expect(page.getByText('อีเมลหรือรหัสผ่านไม่ตรง')).toBeVisible()

  await expect(async () => {
    await submit.click()
    await expect(page.getByText('ลองหลายครั้งเกินไป')).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 8_000 })
})

test('switching language keeps the page to return to', async ({ page }) => {
  await page.goto('/tickets?from=home')
  await page.getByRole('link', { name: 'EN English' }).click()

  await expect(page).toHaveURL('/en/tickets?from=home')
})

test('an active visitor stays logged in', async ({ page, context }) => {
  const email = `${randomUUID()}@example.com`
  const twoDaysAhead = Date.now() / 1000 + 2 * 24 * 60 * 60
  const findCookie = async () =>
    (await context.cookies()).find(({ name }) => name.endsWith('session_token'))

  await signUp(page, email, 'correct-horse')
  await page.waitForLoadState('networkidle')

  // Pretend the visitor logged in five days ago.
  const cookie = await findCookie()
  if (!cookie) throw new Error('Sign up did not set a session cookie')
  await context.addCookies([{ ...cookie, expires: twoDaysAhead }])
  const database = new Client({ connectionString: process.env.E2E_DATABASE_URL })
  await database.connect()
  const { rowCount } = await database.query(
    `update session set expires_at = now() + interval '2 days'
     from "user" where "user".id = session.user_id and "user".email = $1`,
    [email],
  )
  await database.end()
  expect(rowCount).toBe(1)

  await page.goto('/en')

  await expect
    .poll(async () => (await findCookie())?.expires ?? 0)
    .toBeGreaterThan(twoDaysAhead + 60 * 60)
})
