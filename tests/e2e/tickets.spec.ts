import { randomInt, randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { bookTwoSeats, expectNoProblems, payOnFakeStripe } from './book'
import { signUp } from './sign-up'

test.beforeEach(async ({ context }) => {
  const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': address })
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`see a ticket, then cancel it, in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await bookTwoSeats(page, 'curry-paste', 1)
    await payOnFakeStripe(page)

    await page
      .getByRole('link', { name: /Tickets|All tickets/ })
      .filter({ visible: true })
      .first()
      .click()
    await expect(page).toHaveTitle(/My tickets/)
    await expect(page.getByText('1 class coming up')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Pound your own curry paste' })).toBeVisible()
    await expectNoProblems(page)

    await page.getByRole('link', { name: 'Cancel: Pound your own curry paste' }).click()
    await expect(page.getByRole('heading', { name: 'You’ll get a full refund' })).toBeVisible()
    await expect(page).toHaveTitle(/Cancel booking/)
    await expectNoProblems(page)

    await page.getByRole('button', { name: 'Cancel and get refund' }).click()
    await expect(page.getByRole('heading', { name: 'Cancelled' })).toBeFocused()
    await expect(page.getByText('We’re sending ฿1,800 back to you')).toBeVisible()

    await page.getByRole('link', { name: 'Back to tickets' }).click()
    await expect(page.getByRole('heading', { name: 'Your hands are free' })).toBeVisible()
    await expectNoProblems(page)
  })
}

test('a visitor logs in first, and an unknown ticket is a 404', async ({ page }) => {
  await page.goto('/en/tickets')
  await expect(page).toHaveURL(/\/en\/login\?next=/)

  const unknown = `/en/tickets/${randomUUID()}/cancel`
  await page.goto(unknown)
  await expect(page).toHaveURL(/\/en\/login\?next=/)

  await page.getByRole('link', { name: 'Sign up' }).click()
  await page.waitForURL(/\/en\/signup/)
  await signUp(page, `${randomUUID()}@example.com`)
  await expect(page).toHaveURL(unknown)
  await expect(page.getByRole('heading', { name: 'We can’t find that page' })).toBeVisible()
})
