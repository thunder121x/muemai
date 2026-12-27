'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { FormError } from '@/features/auth/form-error'
import { useRouter } from '@/i18n/navigation'
import { acceptTicket } from './transfer-actions'

export function AcceptButton({ token }: { token: string }) {
  const t = useTranslations('accept')
  const router = useRouter()
  const [hasFailed, setHasFailed] = useState(false)
  const [isPending, startTransition] = useTransition()

  const accept = () =>
    startTransition(async () => {
      setHasFailed(false)
      const result = await acceptTicket(token).catch((error: unknown) => {
        console.error('Could not reach the server', error)
        return { status: 'failed' as const }
      })

      if (result.status === 'accepted') return router.replace(`/checkout/${result.bookingId}`)
      if (result.status === 'failed') setHasFailed(true)
      // Otherwise the page itself explains that the link no longer works.
      router.refresh()
    })

  return (
    <div className="flex flex-col gap-2.5">
      <FormError message={hasFailed ? t('failed') : undefined} />
      <button type="button" onClick={accept} disabled={isPending} className="mm-btn">
        {isPending ? t('pending') : t('submit')}
      </button>
    </div>
  )
}
