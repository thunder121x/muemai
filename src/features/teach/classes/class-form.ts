import { z } from 'zod'
import { CRAFTS } from '../../workshops/crafts'

const TITLE_MAX = 80
const LINE_MAX = 200
const TEXT_MAX = 2000
const NUMBER_MAX = 10
const MAX_ITEMS = 20

export const PRICE_BAHT = { min: 50, max: 20_000 }
export const GROUP_SIZE = { min: 1, max: 50 }
export const HOURS = { min: 0.5, max: 12 }

/** Keys under `errors` in messages/*.json. */
export type ClassErrorKey =
  | 'required'
  | 'tooLong'
  | 'photoNeeded'
  | 'craftNeeded'
  | 'priceInvalid'
  | 'groupInvalid'
  | 'hoursInvalid'
const key = (name: ClassErrorKey) => name

const text = (max: number) => z.string().trim().max(max, key('tooLong'))
const needed = (max: number) => text(max).min(1, key('required'))

/** What the form holds. A draft only has to be short enough to save. */
export const classFormSchema = z.object({
  title: text(TITLE_MAX),
  description: text(TEXT_MAX),
  /** One item on each line. */
  included: text(TEXT_MAX),
  photo: text(LINE_MAX),
  photoAlt: text(LINE_MAX),
  titleEn: text(TITLE_MAX),
  descriptionEn: text(TEXT_MAX),
  includedEn: text(TEXT_MAX),
  photoAltEn: text(LINE_MAX),
  craft: z.enum(['', ...CRAFTS]),
  priceBaht: text(NUMBER_MAX),
  groupSize: text(NUMBER_MAX),
  hours: text(NUMBER_MAX),
  isBeginnerFriendly: z.boolean(),
  isSoloFriendly: z.boolean(),
})

export type ClassForm = z.output<typeof classFormSchema>

type Range = { min: number; max: number }

const number = ({ min, max }: Range, message: ClassErrorKey, step = 1) =>
  z
    .string()
    .trim()
    .regex(/^\d+(\.\d+)?$/, key(message))
    .transform(Number)
    .refine((value) => value >= min && value <= max && value % step === 0, key(message))

const lines = (value: string) =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

const items = (schema: z.ZodType<string, string>) =>
  schema
    .transform(lines)
    .refine((list) => list.length <= MAX_ITEMS, key('tooLong'))
    .refine((list) => list.every((line) => line.length <= LINE_MAX), key('tooLong'))

/** A class that is ready to be checked. English is optional: Thai is shown where it is missing. */
export const readyClassSchema = classFormSchema
  .extend({
    title: needed(TITLE_MAX),
    description: needed(TEXT_MAX),
    included: items(needed(TEXT_MAX)),
    includedEn: items(text(TEXT_MAX)),
    photo: text(LINE_MAX).min(1, key('photoNeeded')),
    photoAlt: needed(LINE_MAX),
    craft: z.enum(CRAFTS, key('craftNeeded')),
    priceBaht: number(PRICE_BAHT, 'priceInvalid'),
    groupSize: number(GROUP_SIZE, 'groupInvalid'),
    hours: number(HOURS, 'hoursInvalid', 0.5),
  })
  .transform((form) => ({
    craft: form.craft,
    titleTh: form.title,
    titleEn: form.titleEn || form.title,
    descriptionTh: form.description,
    descriptionEn: form.descriptionEn || form.description,
    includedTh: form.included,
    includedEn: form.includedEn.length > 0 ? form.includedEn : form.included,
    imagePath: form.photo,
    imageAltTh: form.photoAlt,
    imageAltEn: form.photoAltEn || form.photoAlt,
    priceSatang: form.priceBaht * 100,
    groupSize: form.groupSize,
    durationMinutes: form.hours * 60,
    isBeginnerFriendly: form.isBeginnerFriendly,
    isSoloFriendly: form.isSoloFriendly,
  }))

export type ReadyClass = z.output<typeof readyClassSchema>

export const EMPTY_CLASS: ClassForm = {
  title: '',
  description: '',
  included: '',
  photo: '',
  photoAlt: '',
  titleEn: '',
  descriptionEn: '',
  includedEn: '',
  photoAltEn: '',
  craft: '',
  priceBaht: '',
  groupSize: '',
  hours: '',
  isBeginnerFriendly: true,
  isSoloFriendly: true,
}

/** An open class, back in the form. English that only repeats the Thai is left empty. */
export function toClassForm(ready: ReadyClass): ClassForm {
  const own = (en: string, th: string) => (en === th ? '' : en)
  const included = ready.includedTh.join('\n')

  return {
    title: ready.titleTh,
    description: ready.descriptionTh,
    included,
    photo: ready.imagePath,
    photoAlt: ready.imageAltTh,
    titleEn: own(ready.titleEn, ready.titleTh),
    descriptionEn: own(ready.descriptionEn, ready.descriptionTh),
    includedEn: own(ready.includedEn.join('\n'), included),
    photoAltEn: own(ready.imageAltEn, ready.imageAltTh),
    craft: ready.craft,
    priceBaht: String(ready.priceSatang / 100),
    groupSize: String(ready.groupSize),
    hours: String(ready.durationMinutes / 60),
    isBeginnerFriendly: ready.isBeginnerFriendly,
    isSoloFriendly: ready.isSoloFriendly,
  }
}
