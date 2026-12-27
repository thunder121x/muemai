import { randomInt, randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { expectNoProblems } from './book'
import { signUp } from './sign-up'

test('the hand is private, and starts clean', async ({ page }) => {
  await page
    .context()
    .setExtraHTTPHeaders({ 'x-forwarded-for': `10.${randomInt(256)}.${randomInt(256)}.7` })
  await page.goto('/en/hand')
  await expect(page).toHaveURL(/\/en\/login\?next=/)

  await signUp(page, `${randomUUID()}@example.com`)
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await page.goto('/en/hand')
    await expect(page.getByRole('heading', { name: 'Fahsai’s hand' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Your hand, still clean' })).toBeVisible()
    await expectNoProblems(page)
  }

  // Touching a finger leads to its craft, and from there to its classes.
  await page.locator('path[data-craft="weaving"]').click()
  const weaving = page.getByRole('link', { name: 'Weaving Not tried yet' })
  await expect(weaving).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/en/workshops?craft=weaving')
})
