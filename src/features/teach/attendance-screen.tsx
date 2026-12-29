import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icon'
import { Meter } from '@/components/ui/meter'
import { PanelScreen } from '@/features/tickets/panel-screen'
import { Link } from '@/i18n/navigation'
import { formatRoundStart } from '@/lib/format'
import { CheckInButton } from './check-in-button'
import { countPresent, type Attendance } from './queries'

/** The person who booked is number 1. Their guests follow. */
const BOOKER_POSITION = 1

type AttendanceScreenProps = {
  round: Attendance
  /** The booking whose QR code was just scanned. */
  scannedId?: string
}

export function AttendanceScreen({ round, scannedId }: AttendanceScreenProps) {
  const t = useTranslations('teach')
  const locale = useLocale()
  const { present, total } = countPresent(round)
  const scanned = round.bookings.find(({ id }) => id === scannedId)
  const others = round.bookings.filter((booking) => booking !== scanned)

  return (
    <PanelScreen title={t('title')} backHref="/teach">
      <div className="flex flex-col gap-3">
        <section className="mm-glass mm-glass--panel flex flex-col gap-3.5 px-5 py-[18px]">
          <div>
            <h2 className="title-s">{round.title}</h2>
            <p className="text-base">{formatRoundStart(round.startsAt, locale)}</p>
          </div>
          {total > 0 && (
            <div aria-live="polite">
              <Meter label={t('present', { present, total })} value={present} max={total} />
            </div>
          )}
          {total > 0 && round.isOpen && !scannedId && <p className="text-base">{t('scanHint')}</p>}
        </section>
        {!round.isOpen && <p className="mm-note">{t('opens')}</p>}
        {total === 0 && <p className="mm-note">{t('nobody')}</p>}
        {scannedId && !scanned && (
          <p role="alert" className="mm-note mm-note--danger">
            {t('notInClass')}
          </p>
        )}
        {scanned && (
          <section className="mm-glass mm-glass--panel flex flex-col gap-3 p-4">
            <h2 className="title-s">{t('scanned')}</h2>
            <ul className="flex flex-col gap-3">
              <BookingRows booking={scanned} isOpen={round.isOpen} />
            </ul>
          </section>
        )}
        {others.length > 0 && (
          <ul className="flex flex-col gap-3">
            {others.map((booking) => (
              <BookingRows key={booking.id} booking={booking} isOpen={round.isOpen} />
            ))}
          </ul>
        )}
        {total > 0 && <p className="text-base">{t('privacy')}</p>}
        {round.isColorGiven && <p className="mm-note">{t('colorGiven')}</p>}
        {round.canFinish && total > 0 && (
          <div className="mm-glass sticky bottom-[max(18px,env(safe-area-inset-bottom))] z-10 flex rounded-[38px] p-2">
            <Link href={`/teach/${round.id}/done`} className="mm-btn flex-1">
              {t('finish')}
            </Link>
          </div>
        )}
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
