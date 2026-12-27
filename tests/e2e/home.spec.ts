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

test('planned pages say so, and unknown pages are a real 404', async ({ page }) => {
  const planned = await page.goto('/about')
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
    '/login',
    '/signup',
    '/workshops',
    '/en/workshops?craft=cooking',
    '/workshops?craft=weaving&beginner=1',
    '/houses/baan-kanom',
    '/en/houses/baan-mai',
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
