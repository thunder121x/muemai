import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { Icon, type IconName } from '@/components/ui/icon'
import { QrCode } from '@/components/ui/qr-code'
import { getMapUrl, getPlace } from '@/features/booking/place'
import type { BookingDetail } from '@/features/booking/queries'
import { getRefundSteps } from '@/features/workshops/detail/round-options'
import { getRefundDates, getRefundStage } from '@/features/workshops/refund'
import { RefundStepList } from '@/features/workshops/refund-step-list'
import { getPathname, Link } from '@/i18n/navigation'
import { formatDay, formatRoundStart } from '@/lib/format'
import { canMove } from './can-move'
import { NoteForm } from './note-form'
import { PanelScreen } from './panel-screen'

const ART_SIZE = 130

type TicketScreenProps = {
  booking: BookingDetail
  /** What the QR code opens, or nothing once people can't be checked in any more. */
  checkInUrl?: string
  now: Date
}

export function TicketScreen({ booking, checkInUrl, now }: TicketScreenProps) {
  const t = useTranslations('ticket')
  const tBooked = useTranslations('booked')
  const tWorkshop = useTranslations('workshop')
  const locale = useLocale()
  const { id, workshop, startsAt, people } = booking

  return (
    <PanelScreen title={t('title')}>
      <div className="flex flex-col gap-3">
        <section className="mm-glass mm-glass--panel relative flex flex-col gap-3.5 p-5 md:p-7">
          <Image
            src="/brand/art/ticket.png"
            alt=""
            width={ART_SIZE}
            height={ART_SIZE}
            className="absolute -top-[62px] right-1.5"
          />
          <div className="pr-[88px]">
            <h2 className="title-s wrap-anywhere">{workshop.title}</h2>
            <p className="text-base">
              {formatRoundStart(startsAt, locale)} · {tWorkshop('people', { count: people })}
              <br />
              {getPlace(workshop)}
            </p>
          </div>
          {checkInUrl && (
            <>
              <QrCode
                value={checkInUrl}
                label={t('qr')}
                className="mx-auto block w-full max-w-[210px] rounded-(--radius-m)"
              />
              <p className="text-center text-base">{t('scan')}</p>
            </>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <a
              href={getMapUrl(workshop)}
              target="_blank"
              rel="noreferrer"
              className="mm-btn mm-btn--soft mm-btn--s"
            >
              {tBooked('directions')}
            </a>
            <a
              href={getPathname({ href: `/checkout/${id}/calendar`, locale })}
              download
              className="mm-btn mm-btn--soft mm-btn--s"
            >
              {tBooked('calendar')}
            </a>
          </div>
        </section>
        {startsAt > now && <NoteForm bookingId={id} note={booking.noteToTeacher ?? ''} />}
        {startsAt > now && <ChangePlans booking={booking} now={now} />}
      </div>
    </PanelScreen>
  )
}

function ChangePlans({ booking, now }: { booking: BookingDetail; now: Date }) {
  const t = useTranslations('ticket')
  const tWorkshop = useTranslations('workshop')
  const locale = useLocale()
  const { id, startsAt } = booking
  const stage = getRefundStage(startsAt, now)

  return (
    <>
      <h2 className="title-m mt-2">{t('change')}</h2>
      {canMove(booking, now) && (
        <PlanLink
          href={`/tickets/${id}/move`}
          icon="calendar"
          title={t('move')}
          hint={t('moveHint', { date: formatDay(getRefundDates(startsAt).lastFull, locale) })}
        />
      )}
      {booking.movedAt && <p className="mm-note">{t('moved')}</p>}
      <PlanLink href={`/tickets/${id}/send`} icon="person" title={t('send')} hint={t('sendHint')} />
      <PlanLink
        href={`/tickets/${id}/cancel`}
        icon="leave"
        title={stage === 'none' ? t('cancel') : t('cancelRefund')}
        hint={t(`cancelHint.${stage}`)}
      />
      <section className="flex flex-col gap-3 rounded-(--radius-l) bg-surface px-4 py-[18px]">
        <h2 className="title-s">{t('refunds')}</h2>
        <RefundStepList steps={getRefundSteps(startsAt, locale, now, tWorkshop)} />
      </section>
    </>
  )
}

type PlanLinkProps = { href: string; icon: IconName; title: string; hint: string }

function PlanLink({ href, icon, title, hint }: PlanLinkProps) {
  return (
    <Link href={href} className="mm-row">
      <span className="flex flex-none text-on-primary-soft">
        <Icon name={icon} size={24} />
      </span>
      <span className="mm-row__main">
        {title}
        <small>{hint}</small>
      </span>
      <Icon name="next" size={20} />
    </Link>
  )
}
