'use client'

import { useTranslations } from 'next-intl'
import { useOptimistic, useState, useTransition } from 'react'
import { Icon } from '@/components/ui/icon'
import { usePathname, useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { setAttendance } from './actions'

type CheckInButtonProps = { bookingId: string; position: number; name: string; isPresent: boolean }

/** Changes at once, and goes back if it could not be saved. */
export function CheckInButton({ bookingId, position, name, isPresent }: CheckInButtonProps) {
  const t = useTranslations('teach')
  const [isShownPresent, showPresent] = useOptimistic(isPresent)
  const router = useRouter()
  const pathname = usePathname()
  const [error, setError] = useState<'failed' | 'gone'>()
  const [isPending, startTransition] = useTransition()

  const label = isShownPresent ? t('checked') : t('check')

  const toggle = () =>
    startTransition(async () => {
      setError(undefined)
      showPresent(!isPresent)
      const result = await setAttendance({ bookingId, position, isPresent: !isPresent }).catch(
        (cause: unknown) => {
          console.error('Could not reach the server', cause)
          return 'failed' as const
        },
      )
      if (result === 'signedOut') return router.push(withNext('/login', pathname))
      if (result !== 'saved') setError(result)
    })

  return (
    <>
      <button
        type="button"
        aria-pressed={isShownPresent}
        aria-label={`${label}: ${name}`}
        aria-disabled={isPending}
        onClick={isPending ? undefined : toggle}
        className={`mm-btn mm-btn--s px-3.5 ${isShownPresent ? '' : 'mm-btn--soft'}`}
      >
        {isShownPresent && <Icon name="check" size={18} />}
        {label}
      </button>
      {error && (
        <p role="alert" className="w-full text-base text-danger">
          {t(error)}
        </p>
      )}
    </>
  )
}
