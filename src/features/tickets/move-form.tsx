'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { FormError } from '@/features/auth/form-error'
import { useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { moveTicket } from './actions'

/** Dates are already text, because browsers can spell Thai dates differently. */
export type MoveChoice = { id: string; day: string; label: string; hint: string; isOpen: boolean }

type MoveFormProps = { bookingId: string; choices: readonly MoveChoice[]; rules: string }

export function MoveForm({ bookingId, choices, rules }: MoveFormProps) {
  const t = useTranslations('move')
  const router = useRouter()
  const [chosenId, setChosenId] = useState<string>()
  const [error, setError] = useState<'full' | 'gone' | 'failed'>()
  const [isPending, startTransition] = useTransition()
  const chosen = choices.find(({ id, isOpen }) => isOpen && id === chosenId)

  const move = (roundId: string) =>
    startTransition(async () => {
      setError(undefined)
      const result = await moveTicket({ bookingId, roundId }).catch((cause: unknown) => {
        console.error('Could not reach the server', cause)
        return 'failed' as const
      })
      if (result === 'signedOut') {
        return router.push(withNext('/login', `/tickets/${bookingId}/move`))
      }
      // The ticket shows its date, and whether it can still be moved.
      if (result === 'moved' || result === 'closed') return router.replace(`/tickets/${bookingId}`)
      setError(result)
      // The list then shows which dates are left.
      if (result !== 'failed') router.refresh()
    })

  return (
    <>
      <DateList
        choices={choices}
        chosenId={chosen?.id}
        choose={(id) => {
          setError(undefined)
          setChosenId(id)
        }}
      />
      <p className="mm-note">{rules}</p>
      <FormError message={error && t(error)} />
      <button
        type="button"
        onClick={() => (chosen ? move(chosen.id) : undefined)}
        disabled={isPending || !chosen}
        className="mm-btn"
      >
        {isPending ? t('pending') : chosen ? t('submit', { day: chosen.day }) : t('choose')}
      </button>
    </>
  )
}

type DateListProps = {
  choices: readonly MoveChoice[]
  chosenId?: string
  choose: (id: string) => void
}

function DateList({ choices, chosenId, choose }: DateListProps) {
  const t = useTranslations('move')

  return (
    <div role="group" aria-label={t('dates')} className="flex flex-col gap-3">
      {choices.map(({ id, label, hint, isOpen }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === chosenId}
          disabled={!isOpen}
          onClick={() => choose(id)}
          className="mm-pick disabled:cursor-default disabled:border-dashed disabled:text-ink-muted"
        >
          <span className="flex-1">
            {label}
            <small>{hint}</small>
          </span>
        </button>
      ))}
    </div>
  )
}
