import { expect, test } from '@playwright/test'

test('opens a workshop from Home, then picks a round and people', async ({ page }) => {
  await page.goto('/en')
  // The soonest classes are on Home, so which ones depends on the day.
  const soonest = page.getByRole('article').first().getByRole('link')
  const title = await soonest.innerText()
  await soonest.click()
  await expect(page).toHaveURL(/\/en\/workshops\/[a-z-]+$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)

  await page.goto('/en/workshops/kanom-krok')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kanom krok on a charcoal stove')

  const rounds = page.getByRole('group', { name: 'Which day?' }).getByRole('button')
  await expect(rounds).toHaveCount(5)
  await rounds.nth(1).click()
  await expect(rounds.nth(1)).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Add a person' }).click()
  await expect(page.getByText('฿1,300').filter({ visible: true })).toBeVisible()

  // Not logged in yet, so the choice travels through the login page.
  await page.getByRole('button', { name: 'Get hands-on' }).click()
  await expect(page).toHaveURL(/\/en\/login\?next=.*round%3D[0-9a-f-]{36}%26people%3D2$/)
})

test('an unknown workshop is a real 404', async ({ page }) => {
  const response = await page.goto('/workshops/nope')

  expect(response?.status()).toBe(404)
})

test('says which province and which language on every screen size', async ({ page }) => {
  await page.goto('/en/workshops/curry-paste')

  await expect(page.getByText('Phuket')).toBeVisible()
  await expect(page.getByText('Taught in Thai', { exact: true })).toBeVisible()
})
