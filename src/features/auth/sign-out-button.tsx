'use client'

import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'
import { useRouter } from '@/i18n/navigation'
import { authClient } from './auth-client'
import { callAuth } from './call-auth'

type Status = 'idle' | 'pending' | 'failed'

type SignOutButtonProps = { className?: string; children?: ReactNode }

export function SignOutButton({ className = 'min-h-11', children }: SignOutButtonProps) {
  const t = useTranslations()
  const router = useRouter()
  const [status, setStatus] = useState<Status>('idle')

  async function signOut() {
    setStatus('pending')
    const error = await callAuth(() => authClient.signOut())
    setStatus(error ? 'failed' : 'idle')
    if (error) return
    // The page they were on may be private.
    router.replace('/')
    router.refresh()
  }

  return (
    <>
      <button
        type="button"
        onClick={signOut}
        disabled={status === 'pending'}
        className={`cursor-pointer font-semibold ${className}`}
      >
        {children}
        {t('nav.signOut')}
      </button>
      {status === 'failed' && (
        <span role="alert" className="mm-tag mm-tag--danger whitespace-normal">
          {t('errors.signOutFailed')}
        </span>
      )}
    </>
  )
}
