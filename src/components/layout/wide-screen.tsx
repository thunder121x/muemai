import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'

type WideScreenProps = { title: string; lead?: string; backHref: string; children: ReactNode }

/** A page for work, using the full width, with a way back. */
export function WideScreen({ title, lead, backHref, children }: WideScreenProps) {
  const t = useTranslations('nav')

  return (
    <div className="relative">
      <div className="mm-scene absolute inset-x-0 top-0 h-[190px] md:h-[380px]" />
      <div className="hidden md:block">
        <SiteHeader />
      </div>
      <main id="main" className="gutter relative pt-5 pb-[130px] md:pt-[34px] md:pb-20">
        <div className="mb-6 flex items-center gap-3 text-on-hero md:mb-7">
          <Link href={backHref} aria-label={t('back')} className="mm-glass mm-round flex-none">
            <Icon name="back" />
          </Link>
          <div>
            <h1 className="title-m md:text-[clamp(32px,4.4vw,52px)] md:leading-[1.4]">{title}</h1>
            {lead && <p className="body-l max-md:hidden">{lead}</p>}
          </div>
        </div>
        {children}
      </main>
    </div>
  )
}
