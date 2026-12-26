import { getLocale, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { getUpcomingBeginnerWorkshops } from './queries'
import { WorkshopCard } from './workshop-card'

/** null means the database could not be read, which is not the same as having no classes. */
async function loadWorkshops() {
  try {
    return await getUpcomingBeginnerWorkshops(await getLocale())
  } catch (error) {
    console.error('Could not load beginner workshops', error)
    return null
  }
}

export async function BeginnerWorkshops() {
  const [t, workshops] = await Promise.all([getTranslations('home'), loadWorkshops()])

  return (
    <section className="gutter pt-7 md:pt-14">
      <h2 className="title-m md:text-4xl md:leading-[1.4] mb-3.5 md:mb-[22px]">
        {t('beginnerTitle')}
      </h2>
      <WorkshopList workshops={workshops} empty={t('beginnerEmpty')} error={t('beginnerError')} />
    </section>
  )
}

type WorkshopListProps = {
  workshops: Awaited<ReturnType<typeof loadWorkshops>>
  empty: ReactNode
  error: ReactNode
}

function WorkshopList({ workshops, empty, error }: WorkshopListProps) {
  if (!workshops) return <p className="mm-note mm-note--danger">{error}</p>
  if (workshops.length === 0) return <p className="mm-note">{empty}</p>

  return (
    <div className="grid gap-x-6 gap-y-7 md:grid-cols-3">
      {workshops.map((workshop) => (
        <WorkshopCard key={workshop.slug} workshop={workshop} />
      ))}
    </div>
  )
}
