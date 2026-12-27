import { randomInt, randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { expectNoProblems } from './book'
import { signUp } from './sign-up'

test('change a name and a password from the account page', async ({ page }) => {
  await page
    .context()
    .setExtraHTTPHeaders({ 'x-forwarded-for': `10.${randomInt(256)}.${randomInt(256)}.8` })
  await page.goto('/en/account/profile')
  await expect(page).toHaveURL(/\/en\/login\?next=/)

  await signUp(page, `${randomUUID()}@example.com`, 'correct-horse')
  await page.getByRole('link', { name: 'My account' }).click()
  await expect(page.getByRole('heading', { name: 'Fahsai Jaidee' })).toBeVisible()
  await expectNoProblems(page)
  await page
    .getByRole('main')
    .getByRole('link', { name: /^My details/ })
    .click()

  await page.getByLabel('First name').fill('Namfon')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Saved')).toBeVisible()

  await page.getByRole('button', { name: 'Change password' }).click()
  await page.getByLabel('Current password').fill('wrong-password')
  await page.getByLabel('New password').fill('battery-staple')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expectNoProblems(page)
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('That isn’t your current password')).toBeVisible()
  await page.getByLabel('Current password').fill('correct-horse')
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('Password changed.')).toBeVisible()

  await page.goto('/en/account')
  await expect(page.getByRole('heading', { name: 'Namfon Jaidee' })).toBeVisible()
})
