import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('shows three beginner classes in Thai', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('มือใหม่')
  await expect(page.getByRole('article')).toHaveCount(3)
  await expect(page.getByRole('article').first()).toContainText('฿')
})

test('switches to English and back', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'EN English' }).click()

  await expect(page).toHaveURL('/en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Everyone was a beginner once')
  await expect(page.getByRole('heading', { name: 'Good for a first time' })).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(3)

  await page.getByRole('link', { name: 'ไทย ภาษาไทย' }).click()
  await expect(page).toHaveURL('/')
})

test('shared links show a picture, and the title of their own page', async ({ page, request }) => {
  const read = (property: string) =>
    page.locator(`meta[property="og:${property}"]`).getAttribute('content')

  for (const [path, picture] of [
    ['/', 'share-th.jpg'],
    ['/en/workshops/kanom-krok', 'share-en.jpg'],
  ] as const) {
    await page.goto(path)
    const image = (await read('image')) ?? ''
    expect(image).toContain(picture)
    expect((await request.get(image)).headers()['content-type']).toBe('image/jpeg')
    expect(await read('title')).toBe(await page.title())
    expect(await read('description')).toBeTruthy()
  }
})

test('every page says that this is a demo', async ({ page }) => {
  for (const path of ['/en', '/en/login', '/en/workshops/kanom-krok', '/en/nope']) {
    await page.goto(path)
    await expect(page.getByText('Demo site: sample classes, no real payments')).toBeVisible()
  }
})

test('the about page is one step from home and leads to the classes', async ({ page }) => {
  await page.goto('/en')
  await page
    .getByRole('link', { name: /about us/i })
    .filter({ visible: true })
    .click()
  await expect(page).toHaveURL('/en/about')
  await expect(page).toHaveTitle(/About us/)
  await page.getByRole('link', { name: 'Find your first class' }).click()
  await expect(page).toHaveURL('/en/workshops')
})

test('planned pages say so, and unknown pages are a real 404', async ({ page }) => {
  const planned = await page.goto('/terms')
  expect(planned?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'หน้านี้ยังไม่เปื้อนมือ' })).toBeVisible()

  const unknown = await page.goto('/en/nope')
  expect(unknown?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'We can’t find that page' })).toBeVisible()
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const path of [
    '/',
    '/en',
    '/about',
    '/en/about',
    '/login',
    '/signup',
    '/workshops',
    '/en/workshops?craft=cooking',
    '/workshops?craft=muaythai&province=Krabi',
    '/houses/baan-kanom',
    '/en/houses/baan-mai',
    '/workshops?craft=other',
    '/workshops/kanom-krok',
    '/en/workshops/kanom-krok',
  ]) {
    test(`${path} has no accessibility problems or sideways scroll in ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme })
      await page.goto(path)

      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([])

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBe(0)
    })
  }
}
