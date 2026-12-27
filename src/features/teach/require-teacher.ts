import { getLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { getSession } from '@/features/auth/session'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { getOwnHouse } from './queries'

/** For teacher pages: visitors log in first, and everyone without a house gets a 404. */
export async function requireTeacher(path: string) {
  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return redirect({ href: withNext('/login', path), locale })

  const house = await getOwnHouse(session.user.id, locale)
  if (!house) notFound()
  return { locale, house }
}
