import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'

/** One question about a ticket, with a way back to the list. */
export function PanelScreen({ title, children }: { title: string; children: ReactNode }) {
  const t = useTranslations('cancel')

  return (
    <div className="mm-scene min-h-dvh pb-10">
      <div className="hidden md:block">
        <SiteHeader />
      </div>
      <main id="main" className="gutter pt-5 md:pt-8">
        <div className="mx-auto max-w-[560px]">
          <div className="mb-7 flex items-center gap-3">
            <Link href="/tickets" aria-label={t('back')} className="mm-glass mm-round flex-none">
              <Icon name="back" />
            </Link>
            <h1 className="title-m">{title}</h1>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
