import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { AuthScreen } from '@/features/auth/auth-screen'
import { getSession } from '@/features/auth/session'
import { SignUpForm } from '@/features/auth/sign-up-form'
import { redirect } from '@/i18n/navigation'
import { getSafeRedirect, withNext } from '@/lib/safe-redirect'

type SignUpPageProps = { searchParams: Promise<{ next?: string | string[] }> }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('signUp')
  return { title: t('title') }
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const next = getSafeRedirect((await searchParams).next)
  if (await getSession()) redirect({ href: next, locale: await getLocale() })

  const t = await getTranslations()

  return (
    <AuthScreen
      phoneLayout="beside"
      heading={t('signUp.heading')}
      body={t('signUp.body')}
      art="/brand/art/hand-clean.png"
      back={{ href: withNext('/login', next), label: t('nav.back') }}
    >
      <SignUpForm next={next} />
    </AuthScreen>
  )
}
