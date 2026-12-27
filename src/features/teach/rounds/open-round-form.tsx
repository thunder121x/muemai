'use client'

import { useTranslations } from 'next-intl'
import { useState, type FormEvent } from 'react'
import { TextField } from '@/components/ui/text-field'
import { GROUP_SIZE } from '../classes/class-form'
import { openRoundAction } from './actions'
import type { OpenClass } from './queries'

export type DayChoice = { date: string; weekday: string; day: string }

type OpenRoundFormProps = { classes: readonly OpenClass[]; days: readonly DayChoice[] }

const DEFAULT_TIME = '10:00'

export function OpenRoundForm({ classes, days }: OpenRoundFormProps) {
  const t = useTranslations('rounds')
  const [workshopId, setWorkshopId] = useState(classes[0]?.id ?? '')
  const chosen = classes.find(({ id }) => id === workshopId)
  const [date, setDate] = useState(days[0]?.date ?? '')
  const [time, setTime] = useState(DEFAULT_TIME)
  /** Null follows the class. */
  const [seats, setSeats] = useState<string | null>(null)
  const capacity = seats ?? String(chosen?.groupSize ?? '')
  const [isBusy, setIsBusy] = useState(false)
  const [result, setResult] = useState<Awaited<ReturnType<typeof openRoundAction>> | null>(null)

  async function open(event: FormEvent) {
    event.preventDefault()
    setIsBusy(true)
    setResult(null)
    const answer = await openRoundAction({ workshopId, date, time, capacity }).catch(
      (error: unknown) => {
        console.error('Could not reach the server', error)
        return 'failed' as const
      },
    )
    setResult(answer)
    setIsBusy(false)
  }

  return (
    <form
      method="post"
      onSubmit={open}
      noValidate
      className="mm-glass mm-glass--panel flex flex-col gap-3.5 p-[clamp(18px,3vw,28px)]"
    >
      <h2 className="title-s">{t('openTitle')}</h2>
      {classes.length > 1 && (
        <div className="mm-input">
          <label htmlFor="round-class">{t('class')}</label>
          <select
            id="round-class"
            value={workshopId}
            onChange={({ target }) => {
              setWorkshopId(target.value)
              setSeats(null)
            }}
          >
            {classes.map(({ id, title }) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </div>
      )}
      <div role="group" aria-label={t('whichDay')} className="grid grid-cols-5 gap-2">
        {days.map((day) => (
          <button
            key={day.date}
            type="button"
            aria-pressed={day.date === date}
            onClick={() => setDate(day.date)}
            className="mm-day min-w-0"
          >
            {day.weekday}
            <b>{day.day}</b>
          </button>
        ))}
      </div>
      <TextField
        label={t('otherDay')}
        type="date"
        value={date}
        onChange={({ target }) => setDate(target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label={t('start')}
          type="time"
          value={time}
          onChange={({ target }) => setTime(target.value)}
        />
        <TextField
          label={t('seats')}
          type="number"
          inputMode="numeric"
          min={GROUP_SIZE.min}
          max={GROUP_SIZE.max}
          value={capacity}
          onChange={({ target }) => setSeats(target.value)}
        />
      </div>
      {chosen && (
        <p className="text-base text-ink-muted">
          {t('takes', { hours: chosen.durationMinutes / 60 })}
        </p>
      )}
      <button type="submit" disabled={isBusy} className="mm-btn">
        {isBusy ? t('opening') : t('open')}
      </button>
      <p role="status" className={result === 'opened' ? 'font-semibold' : 'sr-only'}>
        {result === 'opened' && t('opened')}
      </p>
      {result && result !== 'opened' && (
        <p role="alert" className="mm-note mm-note--danger">
          {t(`error_${result}`)}
        </p>
      )}
    </form>
  )
}
