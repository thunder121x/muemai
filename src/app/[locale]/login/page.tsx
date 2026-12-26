import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { AuthScreen } from '@/features/auth/auth-screen'
import { getSession } from '@/features/auth/session'
import { SignInForm } from '@/features/auth/sign-in-form'
import { redirect } from '@/i18n/navigation'
import { getSafeRedirect } from '@/lib/safe-redirect'

type LoginPageProps = { searchParams: Promise<{ next?: string | string[] }> }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('signIn')
  return { title: t('title') }
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const next = getSafeRedirect((await searchParams).next)
  if (await getSession()) redirect({ href: next, locale: await getLocale() })

  const t = await getTranslations()

  return (
    <AuthScreen
      phoneLayout="stacked"
      heading={t('signIn.heading')}
      body={t('signIn.body')}
      art="/brand/art/hand-3-stains.png"
      back={{ href: '/', label: t('nav.back') }}
    >
      <SignInForm next={next} />
    </AuthScreen>
  )
}
