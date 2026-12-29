'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { FormError } from '@/features/auth/form-error'
import { Link, useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { cancelTicket } from './actions'

type CancelButtonProps = {
  bookingId: string
  refundSatang: number
  isPaidByOther: boolean
  /** Someone who paid by card decides where the money goes. */
  canChooseWallet: boolean
}

/** The page around it already shows what happens, so one press is enough. */
export function CancelButton(props: CancelButtonProps) {
  const { bookingId, refundSatang, isPaidByOther, canChooseWallet } = props
  const t = useTranslations('cancel')
  const router = useRouter()
  const [error, setError] = useState<'failed' | 'changed'>()
  const [toWallet, setToWallet] = useState(false)
  const [isPending, startTransition] = useTransition()

  const submitText = () => {
    if (isPaidByOther) return t('submitGift')
    return refundSatang > 0 ? t('submit') : t('submitNoRefund')
  }

  const cancel = () =>
    startTransition(async () => {
      setError(undefined)
      const request = { bookingId, expectedRefund: refundSatang, toWallet }
      const result = await cancelTicket(request).catch((cause: unknown) => {
        console.error('Could not reach the server', cause)
        return 'failed' as const
      })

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
      {canChooseWallet && <RefundWay toWallet={toWallet} choose={setToWallet} />}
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

type RefundWayProps = { toWallet: boolean; choose: (toWallet: boolean) => void }

function RefundWay({ toWallet, choose }: RefundWayProps) {
  const t = useTranslations('cancel')
  const ways = [
    { isWallet: false, title: t('wayCard'), hint: t('wayCardHint') },
    { isWallet: true, title: t('wayWallet'), hint: t('wayWalletHint') },
  ]

  return (
    <section className="flex flex-col gap-2 rounded-(--radius-l) bg-surface px-4 py-[18px]">
      <h2 className="title-s mb-1">{t('way')}</h2>
      <div role="group" aria-label={t('way')} className="flex flex-col gap-2">
        {ways.map(({ isWallet, title, hint }) => (
          <button
            key={title}
            type="button"
            aria-pressed={toWallet === isWallet}
            onClick={() => choose(isWallet)}
            className="mm-pick"
          >
            <span className="flex-1">
              {title}
              <small>{hint}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
