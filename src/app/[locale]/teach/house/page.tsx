import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { getReviewSummary, getWaitingReviews } from '@/features/reviews/queries'
import { TeachHouseScreen } from '@/features/teach/house/house-screen'
import { requireTeacher } from '@/features/teach/require-teacher'
import { getOpenClasses } from '@/features/teach/rounds/queries'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('teach')
  return { title: t('tabHouse'), robots: { index: false } }
}

export default async function TeachHousePage() {
  const { house, locale } = await requireTeacher('/teach/house')
  const [summary, waiting, classes] = await Promise.all([
    getReviewSummary(house.id),
    getWaitingReviews(house.id),
    getOpenClasses(house.id, locale),
  ])
  return (
    <TeachHouseScreen
      house={house}
      summary={summary}
      waiting={waiting}
      openClasses={classes.length}
    />
  )
}
