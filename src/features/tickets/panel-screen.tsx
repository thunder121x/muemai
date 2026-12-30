import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'

type PanelScreenProps = { title: string; backHref?: string; children: ReactNode }

/** One narrow column about one thing, with a way back. That is the tickets page by default. */
export function PanelScreen({ title, backHref, children }: PanelScreenProps) {
  const t = useTranslations()

  return (
    <div className="mm-scene min-h-page pb-10">
      <div className="hidden md:block">
        <SiteHeader />
      </div>
      <main id="main" className="gutter pt-5 md:pt-8">
        <div className="mx-auto max-w-[560px]">
          <div className="mb-7 flex items-center gap-3">
            <Link
              href={backHref ?? '/tickets'}
              aria-label={backHref ? t('nav.back') : t('cancel.back')}
              className="mm-glass mm-round flex-none"
            >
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
