import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { getHouseReviews } from '@/features/reviews/queries'
import { ReviewsScreen } from '@/features/reviews/reviews-screen'

type ReviewsPageProps = { params: Promise<{ slug: string }> }

/** Shared by the page and its metadata, so the database is read once. */
const loadReviews = cache(async (slug: string) => getHouseReviews(slug, await getLocale()))

export async function generateMetadata({ params }: ReviewsPageProps): Promise<Metadata> {
  const [house, t] = await Promise.all([
    loadReviews((await params).slug),
    getTranslations('review'),
  ])
  return house ? { title: `${t('heading')} · ${house.name}` } : {}
}

export default async function ReviewsPage({ params }: ReviewsPageProps) {
  const house = await loadReviews((await params).slug)
  if (!house) notFound()

  return <ReviewsScreen {...house} />
}
