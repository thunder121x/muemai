import { expect, test } from 'vitest'
import en from '../../messages/en.json'
import th from '../../messages/th.json'

type Messages = { [key: string]: string | Messages }

const flatten = (messages: Messages, prefix = ''): [string, string][] =>
  Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'string' ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  )

const placeholders = (text: string) => (text.match(/\{\w+|<\w+>/g) ?? []).toSorted()

test('Thai and English have the same keys', () => {
  expect(flatten(en).map(([key]) => key)).toEqual(flatten(th).map(([key]) => key))
})

test('no message is empty, and both languages use the same placeholders', () => {
  const english = new Map(flatten(en))

  for (const [key, thai] of flatten(th)) {
    expect(thai.trim(), key).not.toBe('')
    expect(english.get(key)?.trim(), key).not.toBe('')
    expect(placeholders(english.get(key) ?? ''), key).toEqual(placeholders(thai))
  }
})
