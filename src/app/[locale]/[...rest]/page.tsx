import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { MessageScreen } from '@/components/layout/message-screen'
import { Link } from '@/i18n/navigation'
import { isPlannedPage } from '@/lib/planned-pages'

type RestPageProps = { params: Promise<{ rest: string[] }> }

export const metadata: Metadata = { robots: { index: false } }

/** Designed pages that are not built yet say so. Every other address is a 404. */
export default async function RestPage({ params }: RestPageProps) {
  const { rest } = await params
  if (!isPlannedPage(rest)) notFound()

  const t = await getTranslations('comingSoon')

  return (
    <MessageScreen
      art="/brand/art/hand-clean.png"
      title={t('title')}
      body={t('body')}
      action={
        <Link href="/" className="mm-btn">
          {t('home')}
        </Link>
      }
    />
  )
}
