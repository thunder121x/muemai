import { getLocale } from 'next-intl/server'
import { TabBar } from '@/components/layout/tab-bar'
import { HandStory } from '@/features/home/hand-story'
import { Hero } from '@/features/home/hero'
import { getProvinces } from '@/features/search/queries'
import { BeginnerWorkshops } from '@/features/workshops/beginner-workshops'

/** Home still works without the list: the search then covers all of Thailand. */
async function loadProvinces() {
  try {
    return await getProvinces(await getLocale())
  } catch (error) {
    console.error('Could not load provinces', error)
    return []
  }
}

export default async function HomePage() {
  const provinces = await loadProvinces()

  return (
    <>
      <Hero provinces={provinces} />
      <main id="main">
        <BeginnerWorkshops />
        <HandStory />
      </main>
      <TabBar current="home" />
    </>
  )
}
