import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { bookingIdSchema } from '@/features/booking/schemas'
import { AttendanceScreen } from '@/features/teach/attendance-screen'
import { findOwnAttendance } from '@/features/teach/find-attendance'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('teach')
  return { title: t('title'), robots: { index: false } }
}

type AttendancePageProps = PageProps<'/[locale]/teach/[id]'>

export default async function AttendancePage({ params, searchParams }: AttendancePageProps) {
  // From the QR code on a ticket. Anything else in its place is ignored.
  const scanned = bookingIdSchema.safeParse((await searchParams).booking).data
  const round = await findOwnAttendance((await params).id, (id) =>
    scanned ? `/teach/${id}?booking=${scanned}` : `/teach/${id}`,
  )
  return <AttendanceScreen round={round} scannedId={scanned} />
}
