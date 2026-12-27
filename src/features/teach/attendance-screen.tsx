import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icon'
import { Meter } from '@/components/ui/meter'
import { PanelScreen } from '@/features/tickets/panel-screen'
import { formatRoundStart } from '@/lib/format'
import { CheckInButton } from './check-in-button'
import type { Attendance } from './queries'

/** The person who booked is number 1. Their guests follow. */
const BOOKER_POSITION = 1

export function AttendanceScreen({ round }: { round: Attendance }) {
  const t = useTranslations('teach')
  const locale = useLocale()
  const everyone = round.bookings.flatMap(({ isPresent, guests }) => [{ isPresent }, ...guests])
  const present = everyone.filter(({ isPresent }) => isPresent).length

  return (
    <PanelScreen title={t('title')} backHref="/teach">
      <div className="flex flex-col gap-3">
        <section className="mm-glass mm-glass--panel flex flex-col gap-3.5 px-5 py-[18px]">
          <div>
            <h2 className="title-s">{round.title}</h2>
            <p className="text-base">{formatRoundStart(round.startsAt, locale)}</p>
          </div>
          {everyone.length > 0 && (
            <div aria-live="polite">
              <Meter
                label={t('present', { present, total: everyone.length })}
                value={present}
                max={everyone.length}
              />
            </div>
          )}
        </section>
        {!round.isOpen && <p className="mm-note">{t('opens')}</p>}
        {everyone.length === 0 && <p className="mm-note">{t('nobody')}</p>}
        <ul className="flex flex-col gap-3">
          {round.bookings.map((booking) => (
            <BookingRows key={booking.id} booking={booking} isOpen={round.isOpen} />
          ))}
        </ul>
        {everyone.length > 0 && <p className="text-base">{t('privacy')}</p>}
      </div>
    </PanelScreen>
  )
}

type BookingRowsProps = { booking: Attendance['bookings'][number]; isOpen: boolean }

function BookingRows({ booking, isOpen }: BookingRowsProps) {
  const t = useTranslations('teach')
  const { id, name, fullName, phone, people, note, isPresent, guests } = booking

  return (
    <>
      <PersonRow
        bookingId={id}
        person={{ position: BOOKER_POSITION, name: fullName, phone, isPresent }}
        detail={people === 1 ? t('alone') : t('group', { count: people })}
        note={note}
        isOpen={isOpen}
      />
      {guests.map((guest) => (
        <PersonRow
          key={guest.position}
          bookingId={id}
          person={guest}
          detail={t('withPerson', { name })}
          isOpen={isOpen}
        />
      ))}
    </>
  )
}

type PersonRowProps = {
  bookingId: string
  person: Attendance['bookings'][number]['guests'][number]
  detail: string
  note?: string | null
  isOpen: boolean
}

function PersonRow({ bookingId, person, detail, note, isOpen }: PersonRowProps) {
  const t = useTranslations('teach')
  const { position, name, phone, isPresent } = person

  return (
    <li className="mm-row flex-wrap pr-3">
      <span className="mm-row__main wrap-anywhere">
        {name}
        <small>{detail}</small>
      </span>
      {phone && (
        <a
          href={`tel:${phone}`}
          aria-label={t('call', { name })}
          className="mm-round text-on-primary-soft"
        >
          <Icon name="phone" />
        </a>
      )}
      {isOpen && (
        <CheckInButton
          bookingId={bookingId}
          position={position}
          name={name}
          isPresent={isPresent}
        />
      )}
      {note && (
        <p className="mm-note mm-note--danger w-full flex-col items-start gap-0 wrap-anywhere whitespace-pre-line">
          <b>{t('note')}</b>
          {note}
        </p>
      )}
    </li>
  )
}
