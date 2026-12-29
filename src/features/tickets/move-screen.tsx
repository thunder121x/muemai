import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import type { BookingDetail } from '@/features/booking/queries'
import type { WorkshopDetail } from '@/features/workshops/queries'
import { getRefundStage } from '@/features/workshops/refund'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { formatDay, formatRoundStart, formatWeekday } from '@/lib/format'
import { MoveForm, type MoveChoice } from './move-form'
import { PanelScreen } from './panel-screen'

type Round = WorkshopDetail['rounds'][number]

type MoveScreenProps = {
  booking: BookingDetail
  /** The other dates of this class, full ones too. */
  rounds: readonly Round[]
  now: Date
}

export function MoveScreen({ booking, rounds, now }: MoveScreenProps) {
  const t = useTranslations('move')
  const tWorkshop = useTranslations('workshop')
  const locale = useLocale()
  const { id, workshop, startsAt, people, isPaidByOther } = booking

  const choices = rounds.map((round) => toChoice(round, { people, locale, now, t }))
  const hasChoice = choices.some(({ isOpen }) => isOpen)

  return (
    <PanelScreen title={t('title')} backHref={`/tickets/${id}`}>
      <div className="flex flex-col gap-3">
        <section className="mm-glass flex items-center gap-3 rounded-(--radius-l) p-3">
          <Image
            src={workshop.imagePath}
            alt=""
            width={72}
            height={72}
            className="size-[72px] flex-none rounded-(--radius-m) object-cover"
          />
          <div className="min-w-0">
            <h2 className="title-s wrap-anywhere">{workshop.title}</h2>
            <p className="text-base">
              {t('booked', { date: formatRoundStart(startsAt, locale) })} ·{' '}
              {tWorkshop('people', { count: people })}
            </p>
          </div>
        </section>
        {hasChoice ? (
          <MoveForm
            bookingId={id}
            choices={choices}
            rules={isPaidByOther ? t('rulesGift') : t('rules')}
          />
        ) : (
          <>
            <p className="mm-note">{t('noDates')}</p>
            <Link href={`/tickets/${id}`} className="mm-btn mm-btn--soft">
              {t('keep')}
            </Link>
          </>
        )}
      </div>
    </PanelScreen>
  )
}

type ChoiceOptions = {
  people: number
  locale: Locale
  now: Date
  t: ReturnType<typeof useTranslations<'move'>>
}

function toChoice(round: Round, { people, locale, now, t }: ChoiceOptions): MoveChoice {
  const { id, startsAt, capacity, seatsTaken } = round
  const seatsLeft = Math.max(0, capacity - seatsTaken)
  const isOpen = seatsLeft >= people
  const stage = getRefundStage(startsAt, now)
  const seats =
    seatsLeft === 0 ? t('noSeats') : t(isOpen ? 'seatsLeft' : 'tooFewSeats', { count: seatsLeft })

  return {
    id,
    day: `${formatWeekday(startsAt, locale)} ${formatDay(startsAt, locale)}`,
    label: formatRoundStart(startsAt, locale),
    // A soon date gives up the full refund, so that is said before choosing it.
    hint: isOpen && stage !== 'full' ? `${seats} · ${t(`refund.${stage}`)}` : seats,
    isOpen,
  }
}
