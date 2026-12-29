// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Craft } from '@/features/workshops/crafts'
import messages from '../../../messages/en.json'
import { HAND_CRAFTS } from './fingers'
import type { HandClass, HandPart, Suggestion } from './queries'

const { markHandSeen } = vi.hoisted(() => ({ markHandSeen: vi.fn() }))

vi.mock('./actions', () => ({ markHandSeen }))
vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/components/layout/tab-bar', () => ({ TabBar: () => null }))
vi.mock('@/i18n/navigation', () => ({
  Link: (props: ComponentProps<'a'>) => <a {...props} />,
}))

const t = messages.hand
const START = new Date('2027-01-09T03:00:00Z')

const makeClass = (craft: Craft, change: Partial<HandClass> = {}): HandClass => ({
  id: `${craft}-booking`,
  isUpcoming: false,
  startsAt: START,
  craft,
  slug: `${craft}-class`,
  title: `${craft} class`,
  house: 'Baan',
  canReview: false,
  hasColor: false,
  ...change,
})

type Scene = { stained?: Craft[]; fresh?: Craft[]; booked?: Craft[]; canReview?: boolean }

/** Imported anew each time, because it remembers which stains have dripped. */
async function show({ stained = [], fresh = [], booked = [], canReview = false }: Scene = {}) {
  const { HandScreen } = await import('./hand-screen')
  const classes = [
    ...booked.map((craft) => makeClass(craft, { isUpcoming: true })),
    ...[...stained, ...fresh].map((craft) => makeClass(craft, { canReview })),
  ]
  const parts = HAND_CRAFTS.map((craft): HandPart => {
    const isNew = fresh.includes(craft)
    const stain = {
      craft,
      bookingId: `${craft}-booking`,
      slug: `${craft}-class`,
      title: `${craft} class`,
      appearedAt: START,
      canReview,
      isNew,
    }
    return {
      craft,
      stain: isNew || stained.includes(craft) ? stain : null,
      booking: booked.includes(craft) ? { craft, id: `${craft}-booking` } : null,
    }
  })
  const suggestions = parts
    .filter(({ stain, booking }) => !stain && !booking)
    .map(({ craft }, index): Suggestion => ({ craft, nextAt: index === 0 ? START : null }))
  const ui = (
    <NextIntlClientProvider locale="en" messages={messages}>
      <HandScreen name="Fah" parts={parts} classes={classes} suggestions={suggestions} />
    </NextIntlClientProvider>
  )
  return { ui, ...render(ui) }
}

const partLink = (name: string) =>
  within(screen.getByRole('list', { name: t.partsLabel })).getByRole('link', { name })

beforeEach(() => {
  vi.resetModules()
  markHandSeen.mockReset().mockResolvedValue(undefined)
})
afterEach(cleanup)

test('a clean hand invites a first class, without naming one finger', async () => {
  await show()

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Fah’s hand')
  expect(screen.getByText(t.countNone)).toBeTruthy()
  expect(screen.getByRole('img', { name: t.altNone })).toBeTruthy()
  expect(screen.getByRole('heading', { name: t.suggestFirst })).toBeTruthy()
  expect(screen.getByRole('link', { name: t.findFirst }).getAttribute('href')).toBe('/workshops')
  expect(screen.queryByRole('heading', { name: t.classes })).toBeNull()
  expect(markHandSeen).not.toHaveBeenCalled()
})

test('shows which parts are stained, booked and still clean, each with its own link', async () => {
  const { container } = await show({ stained: ['cooking'], booked: ['pottery'] })

  expect(screen.getByText('1 of 7 crafts tried')).toBeTruthy()
  expect(screen.getByRole('img', { name: 'Your hand, with paint on: Middle finger' })).toBeTruthy()
  expect(partLink('CookingMiddle finger').getAttribute('href')).toBe('/workshops/cooking-class')
  expect(partLink('PotteryBooked').getAttribute('href')).toBe('/tickets/pottery-booking')
  expect(partLink('WeavingNot tried yet').getAttribute('href')).toBe('/workshops?craft=weaving')
  expect(screen.getByRole('heading', { name: t.suggest.dyeing })).toBeTruthy()
  expect(container.querySelector('.hand-paint--new')).toBeNull()
  expect(markHandSeen).not.toHaveBeenCalled()
})

test('a full hand has nothing left to suggest', async () => {
  await show({ stained: [...HAND_CRAFTS] })

  expect(screen.getByText(t.countAll)).toBeTruthy()
  expect(screen.getByRole('link', { name: t.findMore })).toBeTruthy()
  expect(screen.queryByText(/still clean/)).toBeNull()
})

test('a new stain drips on once, and asks how the class was', async () => {
  const { container, unmount, ui } = await show({ fresh: ['cooking'], canReview: true })

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(t.newTitle)
  expect(screen.getByText('Yellow from cooking class, on your middle finger')).toBeTruthy()
  expect(container.querySelectorAll('.hand-paint--new')).toHaveLength(1)
  expect(screen.getByRole('link', { name: t.review }).getAttribute('href')).toBe(
    '/tickets/cooking-booking/review',
  )
  expect(markHandSeen).toHaveBeenCalledExactlyOnceWith(START)

  // Going back in the browser puts the same screen up again.
  unmount()
  const again = render(ui)
  expect(again.container.querySelector('.hand-paint--new')).toBeNull()
  expect(markHandSeen).toHaveBeenCalledTimes(1)
})

test('several new stains share one line', async () => {
  const { container } = await show({ fresh: ['pottery', 'dyeing'] })

  expect(screen.getByText('2 new colors on your hand')).toBeTruthy()
  expect(container.querySelectorAll('.hand-drop')).toHaveLength(2)
  expect(screen.queryByRole('link', { name: t.review })).toBeNull()
})

test('a finger and its item in the list light up together', async () => {
  const { container } = await show()
  const finger = container.querySelector('path[data-craft="weaving"]')!
  const link = partLink('WeavingNot tried yet')

  fireEvent.pointerEnter(finger)
  expect(link.className).toContain('hand-tile--active')
  fireEvent.pointerLeave(finger)
  expect(link.className).not.toContain('hand-tile--active')

  fireEvent.click(finger)
  expect(document.activeElement).toBe(link)
  expect(finger.getAttribute('class')).toContain('hand-part--active')
})

test('lists classes to come and past ones, with a review only where one is missing', async () => {
  await show({ stained: ['cooking'], booked: ['pottery'], canReview: true })

  const list = screen.getByRole('heading', { name: t.classes }).closest('section')!
  const [coming, past] = within(list).getAllByRole('listitem')
  expect(coming?.textContent).toContain(t.upcoming)
  expect(coming?.textContent).toContain('Sat 9 Jan, 10:00')
  expect(past?.textContent).toContain('Went on 9 Jan')
  expect(
    within(past!).getByRole('link', { name: 'Write a review: cooking class' }).getAttribute('href'),
  ).toBe('/tickets/cooking-booking/review')
})
