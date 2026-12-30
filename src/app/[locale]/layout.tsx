import type { Metadata, Viewport } from 'next'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { env } from '@/env'
import { DemoBar } from '@/features/demo/demo-bar'
import { routing } from '@/i18n/routing'
import { fontVariables } from '../fonts'
import '../globals.css'

// Runs before the first paint, so dark mode never flashes white.
const THEME_SCRIPT = `(() => {
  const dark = matchMedia('(prefers-color-scheme: dark)')
  const apply = () => { document.documentElement.dataset.theme = dark.matches ? 'dark' : 'light' }
  apply()
  dark.addEventListener('change', apply)
})()`

const SHARE_LOCALES = { th: 'th_TH', en: 'en_US' } as const
const SHARE_SIZE = { width: 1200, height: 630 } as const

type LayoutProps = { children: ReactNode; params: Promise<{ locale: string }> }

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faa5c5' },
    { media: '(prefers-color-scheme: dark)', color: '#5a1937' },
  ],
}

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('meta')])

  return {
    metadataBase: new URL(env.BETTER_AUTH_URL),
    title: { default: t('title'), template: `%s · ${t('title')}` },
    description: t('description'),
    icons: { icon: '/brand/app-icon.png', apple: '/brand/app-icon.png' },
    // For links shared in chats. Next.js adds the title and description of each page.
    openGraph: {
      type: 'website',
      siteName: t('title'),
      locale: SHARE_LOCALES[locale],
      images: [{ url: `/brand/share-${locale}.jpg`, ...SHARE_SIZE, alt: t('shareAlt') }],
    },
    twitter: { card: 'summary_large_image' },
  }
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

  const t = await getTranslations('nav')

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="mm-btn sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
        >
          {t('skip')}
        </a>
        <DemoBar />
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
