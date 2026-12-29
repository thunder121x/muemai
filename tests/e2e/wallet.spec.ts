import { randomInt } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { bookTwoSeats, expectNoProblems, payOnFakeStripe } from './book'

test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    'x-forwarded-for': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`,
  }),
)

test('add money when it is short, pay from the wallet, cancel and get it back', async ({
  page,
}) => {
  test.slow()
  await bookTwoSeats(page, 'paper-umbrella', 4)
  const booking = page.url()
  await page.getByLabel('Name', { exact: true }).fill('Nok')
  await page.getByRole('button', { name: /^Wallet/ }).click()
  await expect(page.getByText(/^You need ฿1,100 more/)).toBeVisible()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await expectNoProblems(page)
  }
  await page.getByRole('button', { name: 'Add ฿1,500' }).filter({ visible: true }).click()
  await page.getByRole('button', { name: 'Pay', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Your money is in' })).toBeVisible()
  await expect(page.getByText('You now have ฿1,500')).toBeVisible()
  await expectNoProblems(page)
  await page.getByRole('link', { name: 'Finish booking' }).click()
  // The names typed before are still there.
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Nok')
  await page.getByRole('button', { name: 'Pay ฿1,100' }).filter({ visible: true }).click()
  await expect(page).toHaveTitle(/You’re in/)

  await page.goto('/en/account')
  await page.getByRole('link', { name: /^Wallet.*You have ฿400$/ }).click()
  await expect(page.getByRole('listitem').filter({ hasText: '−฿1,100' })).toBeVisible()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await expectNoProblems(page)
  }

  await page.goto(`${booking.replace('/checkout/', '/tickets/')}/cancel`)
  await expect(page.getByText('The money goes back to your wallet right away')).toBeVisible()
  await page.getByRole('button', { name: 'Cancel and get refund' }).click()
  await expect(page.getByText('฿1,100 is back in your wallet')).toBeVisible()
  await page.goto('/en/account/wallet')
  await expect(page.getByRole('listitem').filter({ hasText: '+฿1,100' })).toBeVisible()
  await expect(page.getByText('฿1,500', { exact: true }).first()).toBeVisible()
})

test('a refund of a card payment can go to the wallet', async ({ page }) => {
  await bookTwoSeats(page, 'paper-umbrella', 1)
  await payOnFakeStripe(page)
  await page.goto(`${page.url().replace('/checkout/', '/tickets/')}/cancel`)
  await page.getByRole('button', { name: /^Wallet/ }).click()
  await expectNoProblems(page)
  await page.getByRole('button', { name: 'Cancel and get refund' }).click()
  await expect(page.getByText('฿1,100 is back in your wallet')).toBeVisible()
})
