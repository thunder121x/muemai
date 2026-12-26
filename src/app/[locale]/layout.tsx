import type { Metadata, Viewport } from 'next'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { env } from '@/env'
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

type LayoutProps = { children: ReactNode; params: Promise<{ locale: string }> }

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faa5c5' },
    { media: '(prefers-color-scheme: dark)', color: '#5a1937' },
  ],
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta')

  return {
    metadataBase: new URL(env.BETTER_AUTH_URL),
    title: { default: t('title'), template: `%s · ${t('title')}` },
    description: t('description'),
    icons: { icon: '/brand/app-icon.png', apple: '/brand/app-icon.png' },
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
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
