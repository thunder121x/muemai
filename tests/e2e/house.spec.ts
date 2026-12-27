import { expect, test } from '@playwright/test'

test('from a class to its teacher and back to the class', async ({ page }) => {
  await page.goto('/en/workshops/kanom-krok')
  await page.locator('a[href="/en/houses/baan-kanom"]').click()

  await expect(page).toHaveURL('/en/houses/baan-kanom')
  await expect(page).toHaveTitle(/Baan Kanom/)
  await expect(page.getByRole('heading', { name: 'The teacher’s story' })).toBeVisible()

  await page.getByRole('link', { name: 'Kanom krok on a charcoal stove' }).click()
  await expect(page).toHaveURL(/\/en\/workshops\/kanom-krok\?round=/)
})

test('a house that does not exist is a real 404', async ({ page }) => {
  const response = await page.goto('/houses/nope')

  expect(response?.status()).toBe(404)
})
