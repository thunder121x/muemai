import Image from 'next/image'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon, type IconName } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'

export type SideLink = { href: string; icon: IconName; label: string; isCurrent?: boolean }

type SideFrameProps = {
  title: string
  lead?: string
  /** A picture beside the title. */
  art?: string
  /** Phones only, because larger screens have the menu. */
  backHref?: string
  menuLabel: string
  links: readonly SideLink[]
  /** After the links. */
  menuEnd?: ReactNode
  tabBar: ReactNode
  children: ReactNode
}

/** One part of a larger area: a menu beside it on large screens, tabs below it on phones. */
export function SideFrame(props: SideFrameProps) {
  const { title, lead, art, backHref, menuLabel, links, menuEnd, tabBar, children } = props
  const t = useTranslations('nav')

  return (
    <>
      <div className="relative">
        <div className="mm-scene absolute inset-x-0 top-0 h-[190px] md:h-[380px]" />
        <div className="hidden md:block">
          <SiteHeader />
        </div>
        <main id="main" className="gutter relative pt-5 pb-[130px] md:pt-[34px] md:pb-20">
          <div className="mb-5 flex items-center gap-3 text-on-hero md:mb-7">
            {backHref && (
              <Link
                href={backHref}
                aria-label={t('back')}
                className="mm-glass mm-round flex-none md:hidden"
              >
                <Icon name="back" />
              </Link>
            )}
            <div>
              <h1 className="title-m md:text-[clamp(32px,4.4vw,52px)] md:leading-[1.4]">{title}</h1>
              {lead && <p className="md:body-l">{lead}</p>}
            </div>
            {art && (
              <Image
                src={art}
                alt=""
                width={150}
                height={150}
                className="-my-6 ml-auto size-24 flex-none object-contain md:-my-10 md:size-[150px]"
              />
            )}
          </div>
          <div className="md:grid md:grid-cols-[230px_minmax(0,1fr)] md:items-start md:gap-7">
            <nav aria-label={menuLabel} className="mm-glass mm-side rounded-[34px] max-md:hidden">
              {links.map(({ href, icon, label, isCurrent }) => (
                <Link key={href} href={href} aria-current={isCurrent ? 'page' : undefined}>
                  <Icon name={icon} />
                  {label}
                </Link>
              ))}
              {menuEnd}
            </nav>
            <div className="flex max-w-[820px] min-w-0 flex-col gap-4 md:gap-5">{children}</div>
          </div>
        </main>
      </div>
      {tabBar}
    </>
  )
}
