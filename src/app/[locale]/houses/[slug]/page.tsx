import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { getSession } from '@/features/auth/session'
import { HouseScreen } from '@/features/houses/house-screen'
import { getHouse } from '@/features/houses/queries'

type HousePageProps = { params: Promise<{ slug: string }> }

/** Shared by the page and its metadata, so the database is read once. */
const loadHouse = cache(async (slug: string) => {
  const [locale, session] = await Promise.all([getLocale(), getSession()])
  return getHouse(slug, locale, { userId: session?.user.id })
})

export async function generateMetadata({ params }: HousePageProps): Promise<Metadata> {
  const [house, t] = await Promise.all([loadHouse((await params).slug), getTranslations('house')])
  if (!house) return {}

  const { name, province, story } = house
  return { title: name, description: story || t('description', { name, province }) }
}

export default async function HousePage({ params }: HousePageProps) {
  const house = await loadHouse((await params).slug)
  if (!house) notFound()

  return <HouseScreen house={house} />
}
