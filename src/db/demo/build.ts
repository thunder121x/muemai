import type { Craft } from '../../features/workshops/crafts'

export const SUNDAY = 0
export const MONDAY = 1
export const TUESDAY = 2
export const WEDNESDAY = 3
export const THURSDAY = 4
export const FRIDAY = 5
export const SATURDAY = 6

const SATANG_PER_BAHT = 100

export type FirstRound = {
  weekday: number
  hour: number
  weeksAhead: number
  durationHours: number
}

type Words = { title: string; description: string; included: readonly string[] }

type Sample = {
  houseSlug: string
  slug: string
  /** Which of the five pictures of this craft. */
  picture: 1 | 2 | 3 | 4 | 5
  th: Words
  en: Words
  priceBaht: number
  isBeginnerFriendly?: boolean
  isSoloFriendly?: boolean
  firstRound: FirstRound
}

const PICTURES: Readonly<Record<Craft, { th: string; en: string }>> = {
  cooking: { th: 'ภาพสามมิติของครกหินกับพริก', en: '3D picture of a stone mortar with chillies' },
  pottery: { th: 'ภาพสามมิติของหม้อดินเผา', en: '3D picture of a clay pot' },
  dyeing: { th: 'ภาพสามมิติของหยดสีเหนือชามน้ำย้อม', en: '3D picture of a drop above a bowl of dye' },
  painting: { th: 'ภาพสามมิติของจานสีกับพู่กัน', en: '3D picture of a paint palette and a brush' },
  weaving: { th: 'ภาพสามมิติของหลอดด้ายสีเขียว', en: '3D picture of a spool of green thread' },
  muaythai: { th: 'ภาพสามมิติของนวมมวยสีฟ้า', en: '3D picture of a blue boxing glove' },
  other: { th: 'ภาพสามมิติของดาวสีเหลือง', en: '3D picture of a yellow star' },
}
const HAND_PICTURE = {
  th: 'ภาพสามมิติของมือที่ปลายนิ้วเปื้อนสี',
  en: '3D picture of a hand with paint on the fingertips',
}
const FIRST_HAND_PICTURE = 4

/** Fills in what all sample classes of one craft share. */
export function buildSamples(craft: Craft, samples: readonly Sample[]) {
  return samples.map(({ th, en, picture, priceBaht, ...sample }) => {
    const isHand = craft === 'other' && picture >= FIRST_HAND_PICTURE
    const alt = isHand ? HAND_PICTURE : PICTURES[craft]
    return {
      houseSlug: sample.houseSlug,
      slug: sample.slug,
      craft,
      titleTh: th.title,
      titleEn: en.title,
      descriptionTh: th.description,
      descriptionEn: en.description,
      includedTh: th.included,
      includedEn: en.included,
      imagePath: `/brand/photos/art-${craft}-${picture}.jpg`,
      imageAltTh: alt.th,
      imageAltEn: alt.en,
      priceSatang: priceBaht * SATANG_PER_BAHT,
      isBeginnerFriendly: sample.isBeginnerFriendly ?? true,
      isSoloFriendly: sample.isSoloFriendly ?? true,
      firstRound: sample.firstRound,
    }
  })
}
