import { expect, test } from 'vitest'
import { isPlannedPage } from './planned-pages'

test.each([
  ['workshops'],
  ['checkout/some-id/pay'],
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
  ['houses'],
  ['workshops/kanom-krok'],
  ['workshops/a/b'],
  ['about/team'],
  ['constructor'],
])('%s is not a planned page', (path) => {
  expect(isPlannedPage(path.split('/'))).toBe(false)
})
