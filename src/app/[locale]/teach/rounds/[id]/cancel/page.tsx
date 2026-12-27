import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { requireTeacher } from '@/features/teach/require-teacher'
import { CancelRoundScreen } from '@/features/teach/rounds/cancel-round-screen'
import { getComingRounds } from '@/features/teach/rounds/queries'
import { redirect } from '@/i18n/navigation'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('rounds')
  return { title: t('cancelTitle'), robots: { index: false } }
}

type CancelRoundPageProps = PageProps<'/[locale]/teach/rounds/[id]/cancel'>

export default async function CancelRoundPage({ params }: CancelRoundPageProps) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()

  const { house, locale } = await requireTeacher(`/teach/rounds/${id}/cancel`)
  const [round] = await getComingRounds({ houseId: house.id, locale, roundId: id })
  // Also right after cancelling, when this page refreshes before the form moves on.
  if (!round) return redirect({ href: '/teach/rounds', locale })
  return <CancelRoundScreen round={round} />
}
