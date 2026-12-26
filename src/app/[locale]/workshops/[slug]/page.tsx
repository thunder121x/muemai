import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { getSession } from '@/features/auth/session'
import { choiceSchema } from '@/features/booking/schemas'
import { toRoundOptions } from '@/features/workshops/detail/round-options'
import { WorkshopScreen } from '@/features/workshops/detail/workshop-screen'
import { getWorkshop } from '@/features/workshops/queries'

type WorkshopPageProps = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, unknown>>
}

/** Shared by the page and its metadata, so the database is read once. */
const loadWorkshop = cache(async (slug: string) => {
  const [locale, session] = await Promise.all([getLocale(), getSession()])
  return getWorkshop(slug, locale, { userId: session?.user.id })
})

export async function generateMetadata({ params }: WorkshopPageProps): Promise<Metadata> {
  const workshop = await loadWorkshop((await params).slug)
  return workshop ? { title: workshop.title, description: workshop.description } : {}
}

export default async function WorkshopPage({ params, searchParams }: WorkshopPageProps) {
  const workshop = await loadWorkshop((await params).slug)
  if (!workshop) notFound()

  const [locale, t] = await Promise.all([getLocale(), getTranslations('workshop')])
  const rounds = toRoundOptions(workshop.rounds, locale, new Date(), t)

  const choice = choiceSchema.safeParse(await searchParams)

  return <WorkshopScreen workshop={workshop} rounds={rounds} initialChoice={choice.data} />
}
