import { randomInt, randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { bookTwoSeats, expectNoProblems, payOnFakeStripe } from './book'
import { signUp } from './sign-up'

// Everyone gets their own address, or they would share one sign-up limit.
const newAddress = () => ({
  'x-forwarded-for': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`,
})

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(newAddress()))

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

test('send a ticket to a friend, who signs up to accept it', async ({ page, browser }) => {
  await bookTwoSeats(page, 'curry-paste', 2)
  await payOnFakeStripe(page)
  await page.goto('/en/tickets')
  await page.getByRole('link', { name: 'Send to a friend: Pound' }).click()
  await page.getByRole('button', { name: 'Create a link' }).click()
  const link = await page.getByLabel('Link for your friend').inputValue()
  await expectNoProblems(page)

  const friendContext = await browser.newContext({ extraHTTPHeaders: newAddress() })
  const friend = await friendContext.newPage()
  await friend.goto(link)
  await expect(friend.getByRole('heading', { name: 'Fahsai sent you a ticket' })).toBeVisible()
  await expectNoProblems(friend)
  await friend.getByRole('link', { name: 'Sign up and accept' }).click()
  await friend.waitForURL(/\/en\/signup/)
  await signUp(friend, `${randomUUID()}@example.com`)
  await friend.getByRole('button', { name: 'Accept ticket' }).click()
  await expect(friend.getByRole('heading', { name: 'You’re in. See you!' })).toBeVisible()
  const friendTickets = await friendContext.newPage()
  await friendTickets.goto('/en/tickets')
  await friendTickets
    .getByRole('link', { name: /^View ticket: / })
    .first()
    .click()
  await friendTickets.getByLabel('Note for your teacher').fill('No shrimp, please')
  await friendTickets.getByRole('button', { name: 'Save' }).click()
  await expect(friendTickets.getByText('Saved', { exact: true })).toBeVisible()
  await expectNoProblems(friendTickets)
  await friendTickets.reload()
  await expect(friendTickets.getByLabel('Note for your teacher')).toHaveValue('No shrimp, please')

  // The refund would go to the person who paid, and the page says so.
  await friend.goto('/en/tickets')
  await friend.getByRole('link', { name: 'Cancel: Pound' }).click()
  await expect(friend.getByRole('heading', { name: /person who paid gets/ })).toBeVisible()
  await friendContext.close()

  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'This link no longer works' })).toBeVisible()
  await page.goto('/en/tickets')
  await expect(page.getByRole('heading', { name: 'Sent to a friend' })).toBeVisible()
})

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

test('move a booking to another day, once', async ({ page }) => {
  await bookTwoSeats(page, 'paper-umbrella', 2)
  await payOnFakeStripe(page)
  await page.goto('/en/tickets')
  await page.getByRole('link', { name: /^View ticket: / }).click()
  await page.getByRole('link', { name: /^Move to another day/ }).click()
  await expect(page.getByRole('heading', { name: 'Which day suits you?' })).toBeVisible()
  const day = page.getByRole('button', { name: /seats left$/ }).last()
  const label = (await day.innerText()).split('\n')[0]!
  await day.click()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await expectNoProblems(page)
  }
  await page.getByRole('button', { name: /^Move to / }).click()

  await expect(page.getByRole('heading', { name: 'Your ticket' })).toBeVisible()
  await expect(page.getByText(label)).toBeVisible()
  await expect(page.getByText(/^This booking has been moved once/)).toBeVisible()
  await expect(page.getByRole('link', { name: /^Move to another day/ })).toHaveCount(0)
  await expectNoProblems(page)
  await page.goto(`${page.url()}/move`)
  await expect(page).toHaveURL(/\/en\/tickets\/[0-9a-f-]{36}$/)
})
