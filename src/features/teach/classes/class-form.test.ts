import { describe, expect, test } from 'vitest'
import { EMPTY_CLASS, classFormSchema, readyClassSchema, toClassForm } from './class-form'

const FORM = {
  ...EMPTY_CLASS,
  title: 'ทำขนมครก',
  description: 'ก่อเตาถ่าน',
  included: 'เตา\n\n  แป้ง ',
  photo: '/photos/x.webp',
  photoAlt: 'ขนมครกบนเตา',
  craft: 'cooking' as const,
  priceBaht: '650',
  groupSize: '8',
  hours: '2.5',
}

test('a draft can be empty, but not endless', () => {
  expect(classFormSchema.safeParse(EMPTY_CLASS).success).toBe(true)
  expect(classFormSchema.safeParse({ ...EMPTY_CLASS, title: 'ก'.repeat(81) }).success).toBe(false)
})

describe('a class that is ready', () => {
  test('uses Thai where there is no English', () => {
    expect(readyClassSchema.parse({ ...FORM, titleEn: 'Kanom krok' })).toMatchObject({
      titleTh: 'ทำขนมครก',
      titleEn: 'Kanom krok',
      descriptionEn: 'ก่อเตาถ่าน',
      includedTh: ['เตา', 'แป้ง'],
      includedEn: ['เตา', 'แป้ง'],
      priceSatang: 65_000,
      durationMinutes: 150,
      groupSize: 8,
    })
  })

  test('goes back into the form as it was', () => {
    const form = { ...FORM, included: 'เตา\nแป้ง' }
    expect(toClassForm(readyClassSchema.parse(form))).toEqual(form)
  })

  test.each([
    [{ title: ' ' }, 'required'],
    [{ photo: '' }, 'photoNeeded'],
    [{ craft: '' }, 'craftNeeded'],
    [{ included: '\n' }, 'required'],
    [{ included: 'x\n'.repeat(21) }, 'tooLong'],
    [{ priceBaht: '49' }, 'priceInvalid'],
    [{ priceBaht: '650.50' }, 'priceInvalid'],
    [{ priceBaht: '1e3' }, 'priceInvalid'],
    [{ priceBaht: '' }, 'priceInvalid'],
    [{ groupSize: '0' }, 'groupInvalid'],
    [{ hours: '1.25' }, 'hoursInvalid'],
    [{ hours: '13' }, 'hoursInvalid'],
  ])('refuses %o', (change, message) => {
    const result = readyClassSchema.safeParse({ ...FORM, ...change })
    expect(result.error?.issues[0]?.message).toBe(message)
  })
})
