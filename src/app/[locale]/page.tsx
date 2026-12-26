import { TabBar } from '@/components/layout/tab-bar'
import { HandStory } from '@/features/home/hand-story'
import { Hero } from '@/features/home/hero'
import { BeginnerWorkshops } from '@/features/workshops/beginner-workshops'

export default function HomePage() {
  return (
    <>
      <Hero />
      <main id="main">
        <BeginnerWorkshops />
        <HandStory />
      </main>
      <TabBar current="home" />
    </>
  )
}
