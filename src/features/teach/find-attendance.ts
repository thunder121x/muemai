import { getLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { getSession } from '@/features/auth/session'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { getAttendance, type Attendance } from './queries'

/** For pages about one class: only its own teacher gets past this. */
export async function findOwnAttendance(
  roundId: string,
  getPath: (id: string) => string,
): Promise<Attendance> {
  const id = z.uuid().safeParse(roundId)
  if (!id.success) notFound()

  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return redirect({ href: withNext('/login', getPath(id.data)), locale })

  const round = await getAttendance({ roundId: id.data, userId: session.user.id, locale })
  if (!round) notFound()
  return round
}
