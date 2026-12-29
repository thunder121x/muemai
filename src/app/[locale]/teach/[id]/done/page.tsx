import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { DoneScreen } from '@/features/teach/done-screen'
import { findOwnAttendance } from '@/features/teach/find-attendance'
import { redirect } from '@/i18n/navigation'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('teach')
  return { title: t('finish'), robots: { index: false } }
}

export default async function DonePage({ params }: PageProps<'/[locale]/teach/[id]/done'>) {
  const round = await findOwnAttendance((await params).id, (id) => `/teach/${id}/done`)
  if (!round.canFinish) {
    // That includes right after the button, when this page refreshes before it moves on.
    const href = round.isColorGiven ? '/teach' : `/teach/${round.id}`
    return redirect({ href, locale: await getLocale() })
  }
  return <DoneScreen round={round} />
}
