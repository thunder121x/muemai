export const CRAFTS = [
  'cooking',
  'pottery',
  'dyeing',
  'painting',
  'weaving',
  'muaythai',
  'other',
] as const

export type Craft = (typeof CRAFTS)[number]

export const CRAFT_ART: Readonly<Record<Craft, string>> = {
  cooking: '/brand/art/mortar.png',
  pottery: '/brand/art/pot.png',
  dyeing: '/brand/art/dye.png',
  painting: '/brand/art/paint.png',
  weaving: '/brand/art/spool.png',
  muaythai: '/brand/art/glove.png',
  other: '/brand/art/star.png',
}
