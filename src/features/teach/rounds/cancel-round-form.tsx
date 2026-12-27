'use client'

import { useTranslations } from 'next-intl'
import { useState, type FormEvent } from 'react'
import { TextArea } from '@/components/ui/text-area'
import { Link, useRouter } from '@/i18n/navigation'
import { cancelRoundAction } from './actions'

const REASON_MAX = 500

type CancelRoundFormProps = { roundId: string; hasPeople: boolean }

export function CancelRoundForm({ roundId, hasPeople }: CancelRoundFormProps) {
  const t = useTranslations('rounds')
  const router = useRouter()
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<Exclude<
    Awaited<ReturnType<typeof cancelRoundAction>>,
    'cancelled'
  > | null>(null)
  // Someone may have booked since the page was opened.
  const needsReason = hasPeople || error === 'needReason'

  async function cancel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const reason = String(new FormData(form).get('reason') ?? '').trim()
    if (needsReason && !reason) {
      setError('needReason')
      form.querySelector('textarea')?.focus()
      return
    }

    setIsBusy(true)
    const result = await cancelRoundAction({ roundId, reason }).catch((cause: unknown) => {
      console.error('Could not reach the server', cause)
      return 'failed' as const
    })
    if (result === 'cancelled') return router.replace('/teach/rounds')
    setError(result)
    setIsBusy(false)
  }

  return (
    <form method="post" onSubmit={cancel} noValidate className="flex flex-col gap-3.5">
      {needsReason && (
        <TextArea
          label={t('reason')}
          placeholder={t('reasonPlaceholder')}
          name="reason"
          maxLength={REASON_MAX}
          error={error === 'needReason' ? t('needReason') : undefined}
        />
      )}
      {error && error !== 'needReason' && (
        <p role="alert" className="mm-note mm-note--danger">
          {t(`error_${error}`)}
        </p>
      )}
      <button type="submit" disabled={isBusy} className="mm-btn">
        {isBusy ? t('cancelling') : hasPeople ? t('cancelAndRefund') : t('cancel')}
      </button>
      <Link href="/teach/rounds" className="mm-btn mm-btn--soft">
        {t('keep')}
      </Link>
    </form>
  )
}
