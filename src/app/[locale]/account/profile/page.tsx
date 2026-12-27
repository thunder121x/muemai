import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { AccountFrame } from '@/features/account/account-frame'
import { PasswordSection } from '@/features/account/password-form'
import { getProfile } from '@/features/account/profile'
import { ProfileForm } from '@/features/account/profile-form'
import { getSession } from '@/features/auth/session'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('account')
  return { title: t('profile'), robots: { index: false } }
}

export default async function ProfilePage() {
  const [locale, session, t] = await Promise.all([
    getLocale(),
    getSession(),
    getTranslations('account'),
  ])
  if (!session) return redirect({ href: withNext('/login', '/account/profile'), locale })

  const { email, ...profile } = await getProfile(session.user.id)
  return (
    <AccountFrame title={t('profile')} current="profile">
      <ProfileForm profile={profile} email={email} />
      <PasswordSection />
    </AccountFrame>
  )
}
