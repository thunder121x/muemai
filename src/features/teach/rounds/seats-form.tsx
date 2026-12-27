'use client'

import { useTranslations } from 'next-intl'
import { useState, type FormEvent } from 'react'
import { TextField } from '@/components/ui/text-field'
import { GROUP_SIZE } from '../classes/class-form'
import { changeSeatsAction } from './actions'

type SeatsFormProps = { roundId: string; capacity: number; day: string }

/** One button until it is needed. */
export function SeatsForm({ roundId, capacity, day }: SeatsFormProps) {
  const t = useTranslations('rounds')
  const [isOpen, setIsOpen] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  /** Keyboard users come back to the button they started from. */
  const [wasOpen, setWasOpen] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [error, setError] = useState<string>()

  function open() {
    setIsSaved(false)
    setIsOpen(true)
  }

  function close() {
    setError(undefined)
    setWasOpen(true)
    setIsOpen(false)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const seats = new FormData(event.currentTarget).get('seats')
    setIsBusy(true)
    const result = await changeSeatsAction({ roundId, capacity: seats }).catch((cause: unknown) => {
      console.error('Could not reach the server', cause)
      return 'failed' as const
    })
    setIsBusy(false)
    if (typeof result === 'string') return setError(t(`error_${result}`))
    if (result.status === 'tooFew') return setError(t('tooFew', { count: result.taken }))
    if (result.status === 'gone') return setError(t('error_gone'))
    setIsSaved(true)
    close()
  }

  if (!isOpen) {
    return (
      <>
        <button
          type="button"
          onClick={open}
          autoFocus={wasOpen}
          aria-label={t('changeSeatsOf', { day })}
          className="mm-btn mm-btn--soft mm-btn--s"
        >
          {t('changeSeats')}
        </button>
        {isSaved && (
          <p role="status" className="self-center font-semibold">
            {t('saved')}
          </p>
        )}
      </>
    )
  }

  return (
    <form onSubmit={save} noValidate className="flex w-full flex-wrap items-end gap-2.5">
      <div className="min-w-[130px] flex-1">
        <TextField
          label={t('seats')}
          name="seats"
          type="number"
          inputMode="numeric"
          min={GROUP_SIZE.min}
          max={GROUP_SIZE.max}
          defaultValue={capacity}
          error={error}
          autoFocus
        />
      </div>
      <button type="submit" disabled={isBusy} className="mm-btn mm-btn--s">
        {t('save')}
      </button>
      <button
        type="button"
        disabled={isBusy}
        onClick={close}
        className="mm-btn mm-btn--soft mm-btn--s"
      >
        {t('close')}
      </button>
    </form>
  )
}
