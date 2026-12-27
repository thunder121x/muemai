import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { getSession } from '@/features/auth/session'
import { getOwnHouse, getTeachingRounds } from '@/features/teach/queries'
import { TeachScreen } from '@/features/teach/teach-screen'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('teach')
  return { title: t('title'), robots: { index: false } }
}

export default async function TeachPage() {
  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return redirect({ href: withNext('/login', '/teach'), locale })

  const house = await getOwnHouse(session.user.id, locale)
  if (!house) notFound()

  const now = new Date()
  const rounds = await getTeachingRounds(house.id, locale, now)
  return <TeachScreen house={house.name} rounds={rounds} now={now} />
}
