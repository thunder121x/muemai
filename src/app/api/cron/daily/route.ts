import { createHash, timingSafeEqual } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { env } from '@/env'
import { runDaily } from '@/features/upkeep/run-daily'

/** Many refunds can wait for Stripe one after another. */
export const maxDuration = 300

const hash = (text: string) => createHash('sha256').update(text).digest()

/** Vercel calls this once a day and shows a failed answer in its logs. */
export async function GET(request: Request): Promise<Response> {
  if (!env.CRON_SECRET) return new Response('Not set up', { status: 503 })

  const sent = request.headers.get('authorization') ?? ''
  if (!timingSafeEqual(hash(sent), hash(`Bearer ${env.CRON_SECRET}`))) {
    return new Response('Unauthorized', { status: 401 })
  }

  const unfinished = await runDaily()
  revalidatePath('/', 'layout')
  return Response.json({ unfinished }, { status: unfinished.length > 0 ? 500 : 200 })
}
