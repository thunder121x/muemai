import { expect, test } from '@playwright/test'
import { expectNoProblems } from './book'

test('from Home to a class: search, narrow down, open', async ({ page, isMobile }) => {
  await page.goto('/en')
  if (isMobile) {
    await page.getByRole('link', { name: 'What shall we make this Saturday?' }).click()
    await page.locator('summary').click()
  }
  const form = page.locator('form:visible')
  await form.getByLabel('What to make').selectOption('Cooking')
  await form.getByLabel('When').selectOption('Any day')
  await form.getByRole('button', { name: 'Search' }).click()

  await expect(page).toHaveURL(/\/en\/workshops\?craft=cooking/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('10 workshops found')

  await page.getByRole('link', { name: 'Up to ฿1,000' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('7 workshops found')

  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('10 workshops found')

  await page.getByRole('link', { name: 'Kanom krok on a charcoal stove' }).click()
  await expect(page).toHaveURL(/\/en\/workshops\/kanom-krok\?round=[0-9a-f-]{36}&people=1$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kanom krok')
})

test('a search without results leads to one with results', async ({ page }) => {
  await page.goto('/workshops?craft=muaythai&province=Krabi')
  await expect(page.getByRole('heading', { name: 'ยังไม่มีคลาสแบบนี้' })).toBeVisible()

  await page.getByRole('link', { name: 'ล้างตัวกรองทั้งหมด' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('เจอ 70 เวิร์กช็อป')
})

test('the form follows the search after a filter is used', async ({ page, isMobile }) => {
  await page.goto('/en/workshops?craft=pottery&province=Nowhere&page=9')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('10 workshops found')
  await page.getByRole('link', { name: 'Taught in English' }).click()
  await expect(page).toHaveURL('/en/workshops?craft=pottery&english=1')

  if (isMobile) await page.locator('summary').click()
  const form = page.locator('form:visible')
  await expect(form.getByLabel('What to make')).toHaveValue('pottery')
  await form.getByRole('button', { name: 'Search' }).click()
  await expect(page).toHaveURL(/craft=pottery.*english=1/)
})

test('sorts by distance without sending the location anywhere', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 18.7123, longitude: 99.1234 })
  await page.goto('/en/workshops')
  const sent: string[] = []
  page.on('request', (request) => sent.push(`${request.url()} ${request.postData() ?? ''}`))

  const first = page.getByRole('article').first()
  await page.getByRole('button', { name: 'Near me' }).click()
  await expect(first).toContainText('San Kamphaeng')
  await expect(page.getByText('About 5 km away')).toBeVisible()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await expectNoProblems(page)
  }
  expect(sent.filter((request) => /18\.71|99\.12/.test(request))).toEqual([])
})
