import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { EditorScreen } from '@/features/teach/classes/editor-screen'
import { getOwnClass } from '@/features/teach/classes/queries'
import { requireTeacher } from '@/features/teach/require-teacher'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('classes')
  return { title: t('edit'), robots: { index: false } }
}

export default async function EditClassPage({ params }: PageProps<'/[locale]/teach/classes/[id]'>) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()

  const { house } = await requireTeacher(`/teach/classes/${id}`)
  const existing = await getOwnClass(house.id, id)
  if (!existing) notFound()
  return <EditorScreen house={house} existing={{ id, ...existing }} />
}
