import type { Craft } from '@/features/workshops/crafts'

/** All hand art is drawn on a square of this size. */
export const ART_SIZE = 560

/** From the thumb to the palm, then the base of the thumb. Every craft stains its own part of the hand. */
export const HAND_CRAFTS = [
  'pottery',
  'dyeing',
  'cooking',
  'painting',
  'weaving',
  'muaythai',
  'other',
] as const satisfies readonly Craft[]

type Pour = { x: number; y: number; reach: number }

/** Where a new drop lands, and how far the paint then runs. */
export const POURS: Readonly<Record<Craft, Pour>> = {
  pottery: { x: 80, y: 240, reach: 170 },
  dyeing: { x: 200, y: 62, reach: 165 },
  cooking: { x: 297, y: 14, reach: 205 },
  painting: { x: 386, y: 48, reach: 210 },
  weaving: { x: 480, y: 140, reach: 190 },
  muaythai: { x: 318, y: 446, reach: 110 },
  other: { x: 203, y: 392, reach: 90 },
}
