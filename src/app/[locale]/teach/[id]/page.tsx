import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { getSession } from '@/features/auth/session'
import { AttendanceScreen } from '@/features/teach/attendance-screen'
import { getAttendance } from '@/features/teach/queries'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

type AttendancePageProps = { params: Promise<{ id: string }> }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('teach')
  return { title: t('title'), robots: { index: false } }
}

export default async function AttendancePage({ params }: AttendancePageProps) {
  const roundId = z.uuid().safeParse((await params).id)
  if (!roundId.success) notFound()

  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return redirect({ href: withNext('/login', `/teach/${roundId.data}`), locale })

  const round = await getAttendance({ roundId: roundId.data, userId: session.user.id, locale })
  if (!round) notFound()
  return <AttendanceScreen round={round} />
}
