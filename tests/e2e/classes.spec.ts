import { randomInt, randomUUID } from 'node:crypto'
import { expect, test, type Browser } from '@playwright/test'
import { Client } from 'pg'
import { expectNoProblems } from './book'
import { signUp } from './sign-up'

// Not the houses in teach.spec.ts, because a house has one teacher.
const HOUSES = { desktop: 'baan-din', phone: 'baan-krua' }

async function query(text: string, values: string[]) {
  const database = new Client({ connectionString: process.env.E2E_DATABASE_URL })
  await database.connect()
  try {
    return await database.query<{ slug: string }>(text, values)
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

test('a teacher makes a class, which opens once an admin approves it', async ({
  browser,
}, info) => {
  // Two people sign up and take turns.
  test.slow()
  const title = `ปั้นถ้วย ${randomUUID().slice(0, 8)}`
  const [{ page: teacher, email: teacherEmail }, { page: admin, email: adminEmail }] =
    await Promise.all([join(browser), join(browser)])

  expect((await teacher.goto('/en/teach/classes'))?.status()).toBe(404)
  expect((await admin.goto('/en/admin/classes'))?.status()).toBe(404)
  // What `pnpm houses:owner` and `pnpm admin:add` do.
  await query(
    'update houses set owner_id = (select id from "user" where email = $1) where slug = $2',
    [teacherEmail, HOUSES[info.project.name as keyof typeof HOUSES]],
  )
  await query('insert into admins (user_id) select id from "user" where email = $1', [adminEmail])

  await teacher.goto('/en/teach')
  await teacher.getByRole('link', { name: 'My house' }).filter({ visible: true }).click()
  await teacher.getByRole('link', { name: /^My classes/ }).click()
  await teacher.getByRole('link', { name: 'Create a class', exact: true }).click()
  await teacher.getByRole('button', { name: 'Send for checking' }).click()
  await expect(teacher.getByText('Please add a photo')).toBeVisible()
  await expectNoProblems(teacher)

  await teacher.getByLabel('Add a photo').setInputFiles('public/brand/photos/thai-cooking.jpg')
  await expect(teacher.getByText('Change photo')).toBeVisible()
  await teacher.getByLabel('What’s in the photo', { exact: true }).fill('คนนั่งปั้นดิน')
  await teacher.getByLabel('Class name', { exact: true }).fill(title)
  await teacher.getByRole('button', { name: 'Pottery' }).click()
  await teacher.getByLabel('Price per person').fill('550')
  await teacher.getByLabel('How many people?').fill('6')
  await teacher.getByLabel('How long?').fill('2.5')
  await teacher.getByLabel('What will people do that day?').fill('ปั้นถ้วยใบแรก')
  await teacher.getByLabel('What do you provide?').fill('ดิน\nผ้ากันเปื้อน')
  await teacher.emulateMedia({ colorScheme: 'dark' })
  await expectNoProblems(teacher)
  await teacher.getByRole('button', { name: 'Send for checking' }).click()
  await expect(teacher).toHaveURL('/en/teach/classes')
  const row = teacher.getByRole('link', { name: title })
  await expect(row).toContainText('We’re checking it')

  await admin.goto('/en/account')
  await admin.getByRole('link', { name: /^Check classes/ }).click()
  await expectNoProblems(admin)
  await admin.getByRole('button', { name: `Send back: ${title}` }).click()
  await admin.getByLabel('What needs to change?').fill('ใส่ชื่ออังกฤษด้วย')
  await admin.getByRole('button', { name: 'Send back', exact: true }).click()
  await expect(admin.getByRole('heading', { name: title })).toHaveCount(0)

  await teacher.reload()
  await expect(row).toContainText('ใส่ชื่ออังกฤษด้วย')
  await expectNoProblems(teacher)
  await row.click()
  await teacher.getByText('In English (optional)').click()
  await teacher.getByLabel('Class name in English').fill('Your first cup')
  await teacher.getByRole('button', { name: 'Send for checking' }).click()
  await expect(teacher).toHaveURL('/en/teach/classes')

  await admin.goto('/en/admin/classes')
  await admin.getByRole('button', { name: `Open this class: ${title}` }).click()
  await expect(admin.getByRole('heading', { name: title })).toHaveCount(0)

  const { rows } = await query('select slug from workshops where title_th = $1', [title])
  await teacher.goto(`/en/workshops/${rows[0]!.slug}`)
  await expect(teacher.getByRole('heading', { name: 'Your first cup' })).toBeVisible()
  await expectNoProblems(teacher)
})
