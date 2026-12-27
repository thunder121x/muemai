import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { getIsAdmin } from '@/features/admin/admins'
import { getWaitingClasses } from '@/features/admin/review-class'
import { WaitingScreen } from '@/features/admin/waiting-screen'
import { getSession } from '@/features/auth/session'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin')
  return { title: t('title'), robots: { index: false } }
}

/** Visitors get a 404 too, so nothing says that this page exists. */
export default async function AdminClassesPage() {
  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session || !(await getIsAdmin(session.user.id))) notFound()
  return <WaitingScreen classes={await getWaitingClasses(locale)} />
}
