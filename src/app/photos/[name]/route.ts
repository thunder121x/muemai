import { isPhotoName } from '@/features/photos/photo-path'
import { describeError } from '@/lib/describe-error'
import { isStorageReady, readFile } from '@/lib/storage'

// A photo never changes: a new one gets a new name.
const FOREVER = 'public, max-age=31536000, immutable'

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  if (!isStorageReady || !isPhotoName(name)) return new Response(null, { status: 404 })

  try {
    const photo = await readFile(name)
    if (!photo) return new Response(null, { status: 404 })
    return new Response(photo, {
      headers: { 'content-type': 'image/webp', 'cache-control': FOREVER },
    })
  } catch (error) {
    console.error('Could not read a photo', describeError(error))
    return new Response(null, { status: 502 })
  }
}
