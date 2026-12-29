// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { getDistanceKm, roundDistance } from './distance'
import { NearbyResults } from './nearby-results'

const t = messages.search
const BANGKOK = { latitude: 13.764, longitude: 100.499 }
const CHIANG_MAI = { latitude: 18.79, longitude: 98.985 }
const ITEMS = [
  { id: 'a', place: null, card: <h3>Nowhere</h3> },
  { id: 'b', place: BANGKOK, card: <h3>Bangkok</h3> },
  { id: 'c', place: CHIANG_MAI, card: <h3>Chiang Mai</h3> },
]

const show = (getCurrentPosition?: Geolocation['getCurrentPosition']) => {
  vi.stubGlobal('navigator', {
    ...navigator,
    geolocation: getCurrentPosition && { getCurrentPosition },
  })
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <NearbyResults items={ITEMS} />
    </NextIntlClientProvider>,
  )
}
const press = () => userEvent.click(screen.getByRole('button', { name: t.nearMe }))
const order = () => screen.getAllByRole('heading').map(({ textContent }) => textContent)

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('puts the nearest first, and back again', async () => {
  show((found) => found({ coords: CHIANG_MAI } as GeolocationPosition))
  expect(order()).toEqual(['Nowhere', 'Bangkok', 'Chiang Mai'])
  await press()
  expect(order()).toEqual(['Chiang Mai', 'Bangkok', 'Nowhere'])
  expect(screen.getByText('About 5 km away')).toBeVisible()
  expect(screen.getByText('About 580 km away')).toBeVisible()
  expect(screen.getByRole('status')).toHaveTextContent(t.nearSorted)
  await press()
  expect(order()).toEqual(['Nowhere', 'Bangkok', 'Chiang Mai'])
})

test.each([
  [1, t.near_denied],
  [3, t.near_unavailable],
])('error %i says what to do instead', async (code, message) => {
  show((_found, failed) => failed?.({ code, PERMISSION_DENIED: 1 } as GeolocationPositionError))
  await press()
  expect(screen.getByRole('alert')).toHaveTextContent(message)
})

test('works without location support', async () => {
  show()
  await press()
  expect(screen.getByRole('alert')).toHaveTextContent(t.near_unavailable)
})

test('distances', () => {
  expect(getDistanceKm(BANGKOK, BANGKOK)).toBe(0)
  expect(getDistanceKm(BANGKOK, CHIANG_MAI)).toBeCloseTo(582, -1)
  expect([0, 4, 12, 13].map(roundDistance)).toEqual([5, 5, 10, 15])
})
