import { expect, test } from 'vitest'
import { isPlannedPage } from './planned-pages'

test.each([
  ['workshops'],
  ['houses/baan-kanom'],
  ['about'],
  ['forgot-password'],
  ['terms'],
  ['hand'],
])('%s is a planned page', (path) => {
  expect(isPlannedPage(path.split('/'))).toBe(true)
})

test.each([
  ['nope'],
  ['checkout'],
  ['checkout/some-id'],
  ['checkout/some-id/pay'],
  ['houses'],
  ['workshops/kanom-krok'],
  ['workshops/a/b'],
  ['about/team'],
  ['tickets'],
  ['constructor'],
])('%s is not a planned page', (path) => {
  expect(isPlannedPage(path.split('/'))).toBe(false)
})
