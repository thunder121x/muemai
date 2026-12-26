// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTranslator, NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import messages from '../../../../messages/en.json'
import { BookingBar } from './booking-bar'
import { BookingPanel } from './booking-panel'
import { BookingProvider } from './booking-provider'
import { RefundSteps } from './refund-steps'
import { toRoundOptions } from './round-options'
import { RoundTime } from './round-time'

vi.mock('@/i18n/navigation', () => ({
  Link: ({
    children,
    href,
  }: {
    children: ReactNode
    href: { pathname: string; query: Record<string, string> }
  }) => <a href={`${href.pathname}?${new URLSearchParams(href.query)}`}>{children}</a>,
}))

const NOW = new Date('2027-01-01T03:00:00Z')
const ROUNDS = [
  { id: 'r1', startsAt: '2027-01-09T03:00:00Z', endsAt: '2027-01-09T06:00:00Z', capacity: 3 },
  { id: 'r2', startsAt: '2027-01-04T06:00:00Z', endsAt: '2027-01-04T09:00:00Z', capacity: 2 },
].map((round) => ({
  ...round,
  startsAt: new Date(round.startsAt),
  endsAt: new Date(round.endsAt),
}))

const t = createTranslator({ locale: 'en', messages, namespace: 'workshop' })

function show(rounds = ROUNDS) {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <BookingProvider rounds={toRoundOptions(rounds, 'en', NOW, t)} priceSatang={65_000}>
        <BookingPanel />
        <RoundTime />
        <RefundSteps />
        <BookingBar />
      </BookingProvider>
    </NextIntlClientProvider>,
  )
}

const press = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const checkoutLinks = () =>
  screen.getAllByRole('link', { name: 'Get hands-on' }).map((link) => link.getAttribute('href'))

afterEach(cleanup)

describe('choosing a round and people', () => {
  test('starts with the first round for one person', () => {
    show()

    expect(screen.getByRole('button', { name: 'Sat 9 Jan, 10:00' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(new Set(checkoutLinks())).toEqual(new Set(['/checkout?round=r1&people=1']))
  })

  test('adds up the total and stops at the size of the group', async () => {
    show()

    await press('Add a person')
    await press('Add a person')

    expect(screen.getAllByText('฿1,950').length).toBeGreaterThan(0)
    const add = screen.getByRole('button', { name: 'Add a person' })
    expect(add).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(add)
    // Still focusable, so keyboard users keep their place.
    expect(add).toHaveFocus()
    expect(checkoutLinks()[0]).toBe('/checkout?round=r1&people=3')
  })

  test('cannot go below one person', async () => {
    show()

    await press('Remove a person')

    expect(checkoutLinks()[0]).toBe('/checkout?round=r1&people=1')
  })

  test('lowers the number of people when the new round is smaller', async () => {
    show()
    await press('Add a person')
    await press('Add a person')

    await press('Mon 4 Jan, 13:00')

    expect(checkoutLinks()[0]).toBe('/checkout?round=r2&people=2')
  })

  test('says half or full day for the chosen round', async () => {
    const [first, second] = ROUNDS
    const longRound = { ...second!, endsAt: new Date('2027-01-04T13:00:00Z') }
    show([first!, longRound])
    expect(screen.getByText('Half a day')).toBeVisible()

    await press('Mon 4 Jan, 13:00')

    expect(screen.getByText('Full day')).toBeVisible()
  })

  test('says so when no round is coming', () => {
    show([])

    expect(screen.getByText(messages.workshop.noRounds)).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Get hands-on' })).toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
  })
})

describe('refund steps', () => {
  const currentStep = () =>
    within(screen.getByRole('list'))
      .getAllByRole('listitem')
      .find((item) => item.getAttribute('aria-current') === 'step')

  test('follow the chosen round', async () => {
    show()
    expect(screen.getByText('Until 2 Jan')).toBeVisible()
    expect(screen.getByText('3 to 6 Jan')).toBeVisible()
    expect(screen.getByText('From 7 Jan')).toBeVisible()
    expect(currentStep()).toHaveTextContent('Full refund')

    await press('Mon 4 Jan, 13:00')

    expect(currentStep()).toHaveTextContent('Half back')
  })
})
