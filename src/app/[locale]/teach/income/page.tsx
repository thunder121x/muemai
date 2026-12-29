import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { IncomeScreen } from '@/features/teach/income/income-screen'
import { monthSchema } from '@/features/teach/income/month'
import { getIncome } from '@/features/teach/income/queries'
import { requireTeacher } from '@/features/teach/require-teacher'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('income')
  return { title: t('title'), robots: { index: false } }
}

export default async function IncomePage({ searchParams }: PageProps<'/[locale]/teach/income'>) {
  const { house, locale } = await requireTeacher('/teach/income')
  const month = monthSchema.safeParse((await searchParams).month).data
  const now = new Date()
  const income = await getIncome({ houseId: house.id, locale, month, now })
  return <IncomeScreen house={house.name} income={income} now={now} />
}
