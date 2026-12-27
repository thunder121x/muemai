import sharp from 'sharp'

const MAX_SIDE = 1600
const MAX_PIXELS = 40_000_000
const QUALITY = 80

const startsWith = (bytes: Uint8Array, text: string, offset = 0) =>
  Buffer.from(bytes.subarray(offset, offset + text.length)).toString('latin1') === text

/** Checked before anything tries to open the file. */
function isPhoto(bytes: Uint8Array) {
  return (
    startsWith(bytes, '\xff\xd8\xff') ||
    startsWith(bytes, '\x89PNG') ||
    (startsWith(bytes, 'RIFF') && startsWith(bytes, 'WEBP', 8))
  )
}

/**
 * Makes a new picture from the old one, which leaves out everything else in the file, such as
 * where the photo was taken. Null when it is not a photo.
 */
export async function cleanPhoto(bytes: Uint8Array): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!isPhoto(bytes)) return null
  try {
    const photo = await sharp(bytes, { limitInputPixels: MAX_PIXELS })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toBuffer()
    return new Uint8Array(photo)
  } catch {
    // Broken or far too large. The person is asked for another photo.
    return null
  }
}
