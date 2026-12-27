import sharp from 'sharp'
import { expect, test } from 'vitest'
import { cleanPhoto } from './clean-photo'

const picture = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#fba6c8' } })

test('makes a smaller photo without the place it was taken', async () => {
  const phonePhoto = await picture(3000, 1500)
    .withExif({ IFD3: { GPSLatitude: '13/1 45/1 0/1', GPSLatitudeRef: 'N' } })
    .jpeg()
    .toBuffer()
  expect((await sharp(phonePhoto).metadata()).exif).toBeDefined()

  const { format, width, height, exif } = await sharp((await cleanPhoto(phonePhoto))!).metadata()
  expect({ format, width, height, exif }).toEqual({
    format: 'webp',
    width: 1600,
    height: 800,
    exif: undefined,
  })
})

test.each(['png', 'webp'] as const)('accepts %s and never enlarges it', async (format) => {
  const photo = await cleanPhoto(await picture(300, 200).toFormat(format).toBuffer())
  expect((await sharp(photo!).metadata()).width).toBe(300)
})

test('refuses drawings with code, other files and broken photos', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
  expect(await cleanPhoto(Buffer.from(svg))).toBeNull()
  expect(await cleanPhoto(new Uint8Array())).toBeNull()
  expect(await cleanPhoto(Buffer.from('\xff\xd8\xff broken', 'latin1'))).toBeNull()
})
