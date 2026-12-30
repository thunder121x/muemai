import Image from 'next/image'
import type { ReactNode } from 'react'
import { SiteHeader } from '@/components/layout/site-header'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'

/** Phones only: a big hand above the panel, or a small one beside the heading. */
const PHONE_LAYOUTS = {
  stacked: {
    row: 'flex-col md:flex-row',
    heading: 'title-l text-center md:text-left',
    art: 'w-[280px] -mt-1 -mb-[76px] md:my-0',
  },
  beside: { row: '', heading: 'title-m', art: 'w-[150px]' },
} as const

type AuthScreenProps = {
  phoneLayout: keyof typeof PHONE_LAYOUTS
  heading: string
  body: string
  art: string
  back: { href: string; label: string }
  children: ReactNode
}

/** Shared frame for login and sign up: the hand beside a glass panel. */
export function AuthScreen({ phoneLayout, heading, body, art, back, children }: AuthScreenProps) {
  const layout = PHONE_LAYOUTS[phoneLayout]

  return (
    <div className="mm-scene min-h-page overflow-hidden pb-7 md:pb-16">
      <div className="hidden md:block">
        <SiteHeader />
      </div>
      <main id="main" className="gutter pt-5 md:pt-10 lg:flex lg:items-center lg:gap-12">
        <Link href={back.href} aria-label={back.label} className="mm-glass mm-round md:hidden">
          <Icon name="back" />
        </Link>
        <div
          className={`flex items-center justify-between ${layout.row} md:gap-4 lg:block lg:flex-1`}
        >
          <div>
            <h1 className={`${layout.heading} md:text-[clamp(32px,4.4vw,52px)] md:leading-[1.4]`}>
              {heading}
            </h1>
            <p className="body-l mt-1 hidden max-w-[420px] md:block">{body}</p>
          </div>
          <Image
            src={art}
            alt=""
            width={440}
            height={440}
            preload
            className={`${layout.art} flex-none md:w-[220px] lg:mt-1.5 lg:w-full lg:max-w-[440px]`}
          />
        </div>
        <section className="mm-glass mm-glass--panel mt-3 px-5 py-6 md:p-[clamp(22px,3vw,38px)] lg:mt-0 lg:flex-1">
          {children}
        </section>
      </main>
    </div>
  )
}
