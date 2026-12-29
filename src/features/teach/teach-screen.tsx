import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icon'
import { Meter } from '@/components/ui/meter'
import { CRAFT_ART } from '@/features/workshops/crafts'
import { Link } from '@/i18n/navigation'
import { formatRoundStart, formatTime, getBangkokDay } from '@/lib/format'
import type { TeachingRound } from './queries'
import { TeachFrame } from './teach-frame'

type TeachScreenProps = {
  house: string
  rounds: readonly TeachingRound[]
  waitingReviews: number
  now: Date
}

export function TeachScreen({ house, rounds, waitingReviews, now }: TeachScreenProps) {
  const t = useTranslations('teach')
  const isOver = ({ endsAt, finishedAt }: TeachingRound) => endsAt <= now || finishedAt !== null
  const isToday = ({ startsAt }: TeachingRound) => getBangkokDay(startsAt) <= getBangkokDay(now)
  const teachesToday = rounds.some(({ startsAt }) => getBangkokDay(startsAt) === getBangkokDay(now))
  const today = rounds.filter((round) => !isOver(round) && isToday(round))
  const coming = rounds.filter((round) => !isOver(round) && !isToday(round))
  const recent = rounds.filter(isOver).toReversed()

  return (
    <TeachFrame
      title={teachesToday || today.length > 0 ? t('today') : t('noToday')}
      lead={house}
      current="today"
    >
      <div className="flex flex-col gap-3">
        {today.map((round) => (
          <TodayCard key={round.id} round={round} />
        ))}
        {waitingReviews > 0 && <WaitingLink count={waitingReviews} />}
        <RoundList title={t('recent')} rounds={recent} />
        <RoundList title={t('coming')} rounds={coming} />
        {today.length + coming.length === 0 && <p className="mm-note">{t('noRounds')}</p>}
        <Link href="/teach/rounds" className="mm-btn mm-btn--soft mt-2 self-start">
          <Icon name="plus" size={20} />
          {t('openRound')}
        </Link>
      </div>
    </TeachFrame>
  )
}

function WaitingLink({ count }: { count: number }) {
  const t = useTranslations('teach')

  return (
    <Link href="/teach/house" className="mm-row">
      <Image src="/brand/art/star.png" alt="" width={60} height={60} />
      <span className="mm-row__main">
        {t('newReviews', { count })}
        <small>{t('notAnswered')}</small>
      </span>
      <Icon name="next" size={20} />
    </Link>
  )
}

function TodayCard({ round }: { round: TeachingRound }) {
  const t = useTranslations('teach')
  const tWorkshop = useTranslations('workshop')
  const { id, title, startsAt, endsAt, people, capacity } = round

  return (
    <section className="mm-glass mm-glass--panel flex flex-col gap-3.5 p-5">
      <div>
        <h2 className="title-s">{title}</h2>
        <p className="text-base">
          {tWorkshop('timeRange', { start: formatTime(startsAt), end: formatTime(endsAt) })}
        </p>
      </div>
      <Meter label={t('booked', { people, capacity })} value={people} max={capacity} />
      <Link href={`/teach/${id}`} aria-label={t('seeListOf', { title })} className="mm-btn">
        {t('seeList')}
      </Link>
    </section>
  )
}

function RoundList({ title, rounds }: { title: string; rounds: readonly TeachingRound[] }) {
  const t = useTranslations('teach')
  const locale = useLocale()
  if (rounds.length === 0) return null

  return (
    <section className="mt-3">
      <h2 className="title-m mb-3">{title}</h2>
      <ul className="flex flex-col gap-3">
        {rounds.map(({ id, title: name, craft, startsAt, people, capacity }) => (
          <li key={id}>
            <Link href={`/teach/${id}`} className="mm-row">
              <Image src={CRAFT_ART[craft]} alt="" width={60} height={60} />
              <span className="mm-row__main">
                {name}
                <small>{formatRoundStart(startsAt, locale)}</small>
                <small>{t('booked', { people, capacity })}</small>
              </span>
              <Icon name="next" size={20} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
