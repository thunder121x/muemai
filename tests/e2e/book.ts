import { randomUUID } from 'node:crypto'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { signUp } from './sign-up'

/**
 * From the workshop page, through signing up, to the booking page. Each class has 8 seats, so
 * tests that run at the same time pick different weeks.
 */
export async function bookTwoSeats(page: Page, workshop: string, week = 0) {
  const email = `${randomUUID()}@example.com`
  await page.goto(`/en/workshops/${workshop}`)
  const rounds = page.getByRole('group', { name: 'Which day?' }).getByRole('button')
  await rounds.nth(week).click()
  await page.getByRole('button', { name: 'Add a person' }).click()
  await page.getByRole('button', { name: 'Get hands-on' }).click()
  await page.getByRole('link', { name: 'Sign up' }).click()
  await page.waitForURL(/\/en\/signup/)
  await signUp(page, email)

  await expect(page).toHaveURL(new RegExp(`/en/workshops/${workshop}\\?round=`))
  await expect(page.getByRole('status')).toHaveText('2')
  await page.getByRole('button', { name: 'Get hands-on' }).click()
  await expect(page).toHaveURL(/\/en\/checkout\/[0-9a-f-]{36}$/)
  return email
}

/** From the booking page to the booked page. */
export async function payOnFakeStripe(page: Page) {
  await page.getByLabel('Name', { exact: true }).fill('Nok')
  await page.getByRole('button', { name: 'Go to payment' }).click()
  await page.getByRole('button', { name: 'Pay', exact: true }).click()
  await expect(page).toHaveTitle(/You’re in/)
}

export async function expectNoProblems(page: Page) {
  // While a new page takes over, there is a moment without a title.
  await expect(page).toHaveTitle(/./)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([])
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
}
