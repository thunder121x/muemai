import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { getSession } from '@/features/auth/session'
import { HandScreen } from '@/features/hand/hand-screen'
import { getHand } from '@/features/hand/queries'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('hand')
  return { title: t('metaTitle'), robots: { index: false } }
}

export default async function HandPage() {
  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return redirect({ href: withNext('/login', '/hand'), locale })

  const hand = await getHand(session.user.id, locale)
  return <HandScreen {...hand} name={session.user.name} />
}
