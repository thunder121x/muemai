import { useLocale, useTranslations } from 'next-intl'
import { Meter } from '@/components/ui/meter'
import { Link } from '@/i18n/navigation'
import { formatDay, formatTime, formatWeekday, getBangkokDate } from '@/lib/format'
import { TeachFrame } from '../teach-frame'
import { OpenRoundForm } from './open-round-form'
import type { ComingRound, OpenClass } from './queries'
import { SeatsForm } from './seats-form'

const DAY_MS = 86_400_000
const DAYS_SHOWN = 5

type RoundsScreenProps = {
  house: string
  classes: readonly OpenClass[]
  rounds: readonly ComingRound[]
  now: Date
}

export function RoundsScreen({ house, classes, rounds, now }: RoundsScreenProps) {
  const t = useTranslations('rounds')
  const locale = useLocale()
  // From tomorrow, because classes today are often too soon to book.
  const days = Array.from({ length: DAYS_SHOWN }, (_, index) => {
    const day = new Date(now.getTime() + (index + 1) * DAY_MS)
    return {
      date: getBangkokDate(day),
      weekday: formatWeekday(day, locale),
      day: String(Number(getBangkokDate(day).slice(-2))),
    }
  })

  return (
    <TeachFrame title={t('title')} lead={house} art="/brand/art/calendar.png" current="rounds">
      {classes.length > 0 ? (
        <OpenRoundForm classes={classes} days={days} />
      ) : (
        <div className="mm-glass mm-glass--panel flex flex-col items-start gap-4 p-6">
          <p>{t('noClasses')}</p>
          <Link href="/teach/classes" className="mm-btn">
            {t('toClasses')}
          </Link>
        </div>
      )}
      {classes.length > 0 && rounds.length === 0 && <p className="mm-note">{t('none')}</p>}
      <ul className="flex flex-col gap-3">
        {rounds.map((round) => (
          <li key={round.id}>
            <RoundCard round={round} />
          </li>
        ))}
      </ul>
    </TeachFrame>
  )
}

function RoundCard({ round }: { round: ComingRound }) {
  const t = useTranslations('rounds')
  const tTeach = useTranslations('teach')
  const tWorkshop = useTranslations('workshop')
  const locale = useLocale()
  const { id, title, startsAt, endsAt, people, capacity } = round
  const day = `${formatWeekday(startsAt, locale)} ${formatDay(startsAt, locale)}`

  return (
    <section className="flex flex-col gap-3 rounded-(--radius-l) bg-surface px-4 py-[18px] md:px-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="title-s">{day}</h2>
          <p className="text-base wrap-anywhere text-ink-muted">
            {title} ·{' '}
            {tWorkshop('timeRange', { start: formatTime(startsAt), end: formatTime(endsAt) })}
          </p>
        </div>
        {people >= capacity && <span className="mm-tag mm-tag--warning">{t('full')}</span>}
      </div>
      <Meter label={tTeach('booked', { people, capacity })} value={people} max={capacity} />
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/teach/${id}`}
          aria-label={t('peopleOf', { day })}
          className="mm-btn mm-btn--soft mm-btn--s"
        >
          {t('people')}
        </Link>
        <Link
          href={`/teach/rounds/${id}/cancel`}
          aria-label={t('cancelOf', { day })}
          className="mm-btn mm-btn--soft mm-btn--s"
        >
          {t('cancel')}
        </Link>
        <SeatsForm roundId={id} capacity={capacity} day={day} />
      </div>
    </section>
  )
}
