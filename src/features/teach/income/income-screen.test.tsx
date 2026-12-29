// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { expect, test, vi } from 'vitest'
import messages from '../../../../messages/en.json'
import { IncomeScreen } from './income-screen'
import type { Income } from './queries'

vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const INCOME: Income = {
  monthStart: new Date('2026-12-31T17:00:00Z'),
  previousMonth: '2026-12',
  nextMonth: null,
  people: 2,
  earnedSatang: 195_000,
  feeSatang: 29_250,
  ownSatang: 165_750,
  classes: [
    {
      id: 'r1',
      title: 'Kanom',
      craft: 'cooking',
      startsAt: new Date('2027-01-09T03:00:00Z'),
      people: 2,
      earnedSatang: 195_000,
      feeSatang: 29_250,
      hasLateCancellation: true,
    },
  ],
}
const NOW = new Date('2027-01-20T05:00:00Z')

const show = (income: Income) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <IncomeScreen house="Baan" income={income} now={NOW} />
    </NextIntlClientProvider>,
  )

test('shows what is left after the fee, and only months there are', () => {
  show(INCOME)
  expect(screen.getByRole('heading', { name: 'Jan' })).toBeVisible()
  expect(screen.getByText('−฿292.50')).toBeVisible()
  expect(screen.getByText('฿1,657.50')).toBeVisible()
  expect(screen.getByText('Sat 9 Jan · 2 people')).toBeVisible()
  expect(screen.getByText(messages.income.lateCancellation)).toBeVisible()
  expect(screen.getByRole('link', { name: 'Previous month' })).toHaveAttribute(
    'href',
    '/teach/income?month=2026-12',
  )
  expect(screen.queryByRole('link', { name: 'Next month' })).toBeNull()
})

test('says when a month has no classes', () => {
  show({ ...INCOME, classes: [], people: 0, earnedSatang: 0, feeSatang: 0, ownSatang: 0 })
  expect(screen.getByText(messages.income.none)).toBeVisible()
})
