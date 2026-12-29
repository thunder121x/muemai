import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { TabBar } from '@/components/layout/tab-bar'
import { AboutScreen } from '@/features/about/about-screen'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('about')
  return { title: t('title'), description: t('body') }
}

export default function AboutPage() {
  return (
    <>
      <AboutScreen />
      <TabBar />
    </>
  )
}
