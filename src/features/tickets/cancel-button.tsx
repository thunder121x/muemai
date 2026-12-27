'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { FormError } from '@/features/auth/form-error'
import { Link, useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { cancelTicket } from './actions'

type CancelButtonProps = { bookingId: string; refundSatang: number; isPaidByOther: boolean }

/** The page around it already shows what happens, so one press is enough. */
export function CancelButton({ bookingId, refundSatang, isPaidByOther }: CancelButtonProps) {
  const t = useTranslations('cancel')
  const router = useRouter()
  const [error, setError] = useState<'failed' | 'changed'>()
  const [isPending, startTransition] = useTransition()

  const submitText = () => {
    if (isPaidByOther) return t('submitGift')
    return refundSatang > 0 ? t('submit') : t('submitNoRefund')
  }

  const cancel = () =>
    startTransition(async () => {
      setError(undefined)
      const result = await cancelTicket({ bookingId, expectedRefund: refundSatang }).catch(
        (cause: unknown) => {
          console.error('Could not reach the server', cause)
          return 'failed' as const
        },
      )

      if (result === 'signedOut') {
        return router.push(withNext('/login', `/tickets/${bookingId}/cancel`))
      }
      // The class has started, or the ticket is with a friend now. The list shows which.
      if (result === 'closed') return router.replace('/tickets')
      if (result === 'failed' || result === 'changed') setError(result)
      // The page shows how the booking is now: cancelled, or with today's refund.
      if (result !== 'failed') router.refresh()
    })

  return (
    <div className="mt-4 flex flex-col gap-2.5">
      <FormError message={error && t(error)} />
      <button type="button" onClick={cancel} disabled={isPending} className="mm-btn">
        {isPending ? t('pending') : submitText()}
      </button>
      <Link href={`/tickets/${bookingId}/send`} className="mm-btn mm-btn--soft">
        {t('sendInstead')}
      </Link>
      <Link href="/tickets" className="mm-btn mm-btn--soft">
        {t('keep')}
      </Link>
    </div>
  )
}
