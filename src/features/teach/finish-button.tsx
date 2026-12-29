'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { finishClassAction } from './actions'

export function FinishButton({ roundId }: { roundId: string }) {
  const t = useTranslations('teach')
  const router = useRouter()
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<'nobody' | 'gone' | 'failed'>()

  async function finish() {
    setIsBusy(true)
    setError(undefined)
    const result = await finishClassAction({ roundId }).catch((cause: unknown) => {
      console.error('Could not reach the server', cause)
      return 'failed' as const
    })
    if (result === 'finished') return router.replace('/teach')
    if (result === 'signedOut') return router.push(withNext('/login', `/teach/${roundId}/done`))
    setError(result)
    setIsBusy(false)
  }

  return (
    <>
      {error && (
        <p role="alert" className="mm-note mm-note--danger text-left">
          {t(`finish_${error}`)}
        </p>
      )}
      <button type="button" onClick={finish} disabled={isBusy} className="mm-btn">
        {isBusy ? t('finishing') : t('giveColor')}
      </button>
    </>
  )
}
