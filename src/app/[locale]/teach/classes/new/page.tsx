import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { EditorScreen } from '@/features/teach/classes/editor-screen'
import { requireTeacher } from '@/features/teach/require-teacher'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('classes')
  return { title: t('create'), robots: { index: false } }
}

export default async function NewClassPage() {
  const { house } = await requireTeacher('/teach/classes/new')
  return <EditorScreen house={house} />
}
