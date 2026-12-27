'use client'

import { useTranslations } from 'next-intl'
import { useState, type FormEvent } from 'react'
import { TextArea } from '@/components/ui/text-area'
import { decide, type DecisionResult } from './actions'

const REASON_MAX = 500

type DecisionFormProps = { id: string; revision: string; title: string }

export function DecisionForm({ id, revision, title }: DecisionFormProps) {
  const t = useTranslations('admin')
  const [isReturning, setIsReturning] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  const [result, setResult] = useState<DecisionResult | 'needReason' | null>(null)

  async function send(decision: object) {
    setIsBusy(true)
    const answer = await decide({ id, revision, ...decision }).catch((error: unknown) => {
      console.error('Could not reach the server', error)
      return 'failed' as const
    })
    setResult(answer)
    // Once decided, this card goes away with the refreshed page.
    if (answer !== 'decided') setIsBusy(false)
  }

  function sendBack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reason = String(new FormData(event.currentTarget).get('reason')).trim()
    if (!reason) {
      setResult('needReason')
      event.currentTarget.querySelector('textarea')?.focus()
      return
    }
    void send({ decision: 'return', reason })
  }

  return (
    <form onSubmit={sendBack} noValidate className="flex flex-col gap-3">
      {isReturning && (
        <TextArea
          label={t('reason')}
          hint={t('reasonHint')}
          name="reason"
          maxLength={REASON_MAX}
          autoFocus
          error={result === 'needReason' ? t('needReason') : undefined}
        />
      )}
      {(result === 'changed' || result === 'failed') && (
        <p role="alert" className="mm-note mm-note--danger">
          {t(result)}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {isReturning ? (
          <>
            <button type="submit" disabled={isBusy} className="mm-btn">
              {t('sendBack')}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setIsReturning(false)
                setResult(null)
              }}
              className="mm-btn mm-btn--soft"
            >
              {t('cancel')}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => send({ decision: 'approve' })}
              aria-label={t('approveOf', { title })}
              className="mm-btn"
            >
              {t('approve')}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setIsReturning(true)}
              aria-label={t('sendBackOf', { title })}
              className="mm-btn mm-btn--soft"
            >
              {t('sendBack')}
            </button>
          </>
        )}
      </div>
    </form>
  )
}
