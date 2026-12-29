import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { getSession } from '@/features/auth/session'
import { bookingIdSchema } from '@/features/booking/schemas'
import { AttendanceScreen } from '@/features/teach/attendance-screen'
import { findOwnAttendance } from '@/features/teach/find-attendance'
import { getScannedRound } from '@/features/teach/scanned-round'
import { redirect } from '@/i18n/navigation'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('teach')
  return { title: t('title'), robots: { index: false } }
}

type AttendancePageProps = PageProps<'/[locale]/teach/[id]'>

export default async function AttendancePage({ params, searchParams }: AttendancePageProps) {
  // From the QR code on a ticket. Anything else in its place is ignored.
  const scanned = bookingIdSchema.safeParse((await searchParams).booking).data
  const { id: askedId } = await params
  const session = scanned && (await getSession())
  const currentId = session && (await getScannedRound(scanned, session.user.id))
  if (currentId && currentId !== askedId) {
    const href = `/teach/${currentId}?booking=${scanned}`
    return redirect({ href, locale: await getLocale() })
  }

  const round = await findOwnAttendance(askedId, (id) =>
    scanned ? `/teach/${id}?booking=${scanned}` : `/teach/${id}`,
  )
  return <AttendanceScreen round={round} scannedId={scanned} />
}
