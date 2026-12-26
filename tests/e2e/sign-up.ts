import type { Page } from '@playwright/test'

/** Starts on the sign-up page in English, unless the test is already there. */
export async function signUp(page: Page, email: string, password = 'correct-horse') {
  if (!page.url().includes('/en/signup')) await page.goto('/en/signup')
  await page.getByLabel('First name').fill('Fahsai')
  await page.getByLabel('Last name').fill('Jaidee')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Phone').fill('081 234 5678')
  await page.getByLabel('Password').fill(password)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Sign up' }).click()

  await page.waitForURL((url) => !url.pathname.endsWith('/signup'))
}
