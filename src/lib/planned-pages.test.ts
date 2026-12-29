import { expect, test } from 'vitest'
import { isPlannedPage } from './planned-pages'

test.each([['privacy'], ['forgot-password'], ['terms']])('%s is a planned page', (path) => {
  expect(isPlannedPage(path.split('/'))).toBe(true)
})

test.each([
  ['nope'],
  ['checkout'],
  ['checkout/some-id'],
  ['checkout/some-id/pay'],
  ['hand'],
  ['houses'],
  ['houses/baan-kanom'],
  ['workshops'],
  ['workshops/kanom-krok'],
  ['workshops/a/b'],
  ['about'],
  ['terms/old'],
  ['tickets'],
  ['constructor'],
])('%s is not a planned page', (path) => {
  expect(isPlannedPage(path.split('/'))).toBe(false)
})
