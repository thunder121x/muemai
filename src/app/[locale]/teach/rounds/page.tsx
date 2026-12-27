import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { requireTeacher } from '@/features/teach/require-teacher'
import { getComingRounds, getOpenClasses } from '@/features/teach/rounds/queries'
import { RoundsScreen } from '@/features/teach/rounds/rounds-screen'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('rounds')
  return { title: t('title'), robots: { index: false } }
}

export default async function RoundsPage() {
  const { house, locale } = await requireTeacher('/teach/rounds')
  const now = new Date()
  const [classes, rounds] = await Promise.all([
    getOpenClasses(house.id, locale),
    getComingRounds({ houseId: house.id, locale, now }),
  ])
  return <RoundsScreen house={house.name} classes={classes} rounds={rounds} now={now} />
}
