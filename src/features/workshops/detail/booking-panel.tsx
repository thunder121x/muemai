'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { Icon } from '@/components/ui/icon'
import { formatBaht } from '@/lib/format'
import { BookingLink } from './booking-link'
import { useBooking } from './booking-provider'

/** A glass panel beside the photo on large screens, a plain section on smaller ones. */
export function BookingPanel() {
  const t = useTranslations('workshop')
  const { round, people, priceSatang, totalSatang } = useBooking()

  return (
    <aside className="mm-glass mm-glass--panel flex flex-col gap-5 max-lg:rounded-none max-lg:bg-transparent max-lg:shadow-none max-lg:backdrop-filter-none max-lg:after:hidden lg:p-7">
      <Image
        src="/brand/art/ticket.png"
        alt=""
        width={140}
        height={140}
        className="absolute -top-[70px] right-[18px] hidden lg:block"
      />
      <p className="hidden lg:block">
        <span className="title-l">{formatBaht(priceSatang)}</span> {t('perPerson')}
      </p>
      {round ? (
        <>
          <RoundPicker />
          <PeopleCounter />
          <p className="hidden items-center justify-between border-t border-(--border) pt-4 lg:flex">
            <span className="label">{t('total', { count: people })}</span>
            <span className="title-s">{formatBaht(totalSatang)}</span>
          </p>
          <BookingLink className="hidden w-full lg:inline-flex" />
        </>
      ) : (
        <p className="mm-note">{t('noRounds')}</p>
      )}
    </aside>
  )
}

function RoundPicker() {
  const t = useTranslations('workshop')
  const { rounds, round: chosen, chooseRound } = useBooking()
  const labelId = useId()

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-2.5">
      <span id={labelId} className="label">
        {t('whichDay')}
      </span>
      <div className="flex gap-2">
        {rounds.map(({ id, labelRest, weekday, dayOfMonth }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === chosen?.id}
            onClick={() => chooseRound(id)}
            className="mm-day min-w-0"
          >
            {weekday} <b>{dayOfMonth}</b> <span className="sr-only">{labelRest}</span>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-ink-muted">
        {chosen?.day} {chosen?.time}
      </p>
    </div>
  )
}

function PeopleCounter() {
  const t = useTranslations('workshop')
  const { people, canAdd, canRemove, addPeople } = useBooking()
  // aria-disabled keeps keyboard focus on the button when a limit is reached.
  const button =
    'mm-round size-11 rounded-full border-[1.5px] border-(--control-border) bg-surface-raised aria-disabled:cursor-default aria-disabled:border-dashed aria-disabled:text-ink-muted'

  return (
    <div className="flex items-center justify-between">
      <span className="label">{t('howMany')}</span>
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label={t('removePerson')}
          aria-disabled={!canRemove}
          onClick={() => addPeople(-1)}
          className={button}
        >
          <Icon name="minus" />
        </button>
        <output className="title-s min-w-5 text-center">{people}</output>
        <button
          type="button"
          aria-label={t('addPerson')}
          aria-disabled={!canAdd}
          onClick={() => addPeople(1)}
          className={button}
        >
          <Icon name="plus" />
        </button>
      </div>
    </div>
  )
}
