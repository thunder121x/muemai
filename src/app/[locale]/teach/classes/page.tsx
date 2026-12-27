import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { ClassesScreen } from '@/features/teach/classes/classes-screen'
import { getOwnClasses } from '@/features/teach/classes/queries'
import { requireTeacher } from '@/features/teach/require-teacher'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('classes')
  return { title: t('title'), robots: { index: false } }
}

export default async function ClassesPage() {
  const { house, locale } = await requireTeacher('/teach/classes')
  const classes = await getOwnClasses(house.id, locale)
  return <ClassesScreen house={house.name} classes={classes} />
}
