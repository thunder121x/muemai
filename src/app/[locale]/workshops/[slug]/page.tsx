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
const loadWorkshop = cache(async (slug: string, roundId?: string) => {
  const [locale, session] = await Promise.all([getLocale(), getSession()])
  return getWorkshop(slug, locale, { userId: session?.user.id, roundId })
})

async function readPage({ params, searchParams }: WorkshopPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const choice = choiceSchema.safeParse(query).data
  return { workshop: await loadWorkshop(slug, choice?.round), choice }
}

export async function generateMetadata(props: WorkshopPageProps): Promise<Metadata> {
  const { workshop } = await readPage(props)
  return workshop ? { title: workshop.title, description: workshop.description } : {}
}

export default async function WorkshopPage(props: WorkshopPageProps) {
  const { workshop, choice } = await readPage(props)
  if (!workshop) notFound()

  const [locale, t] = await Promise.all([getLocale(), getTranslations('workshop')])
  const rounds = toRoundOptions(workshop.rounds, locale, new Date(), t)

  return <WorkshopScreen workshop={workshop} rounds={rounds} initialChoice={choice} />
}
