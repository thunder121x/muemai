import type { useTranslations } from 'next-intl'
import type { Locale } from '@/i18n/routing'
import {
  formatDay,
  formatDayRange,
  formatRoundStart,
  formatTime,
  formatWeekday,
} from '@/lib/format'
import type { WorkshopDetail } from '../queries'
import { getRefundDates, getRefundStage, type RefundStage } from '../refund'

const LONGEST_HALF_DAY_MS = 5 * 3_600_000

type WorkshopText = ReturnType<typeof useTranslations<'workshop'>>
type Round = WorkshopDetail['rounds'][number]
export type RefundStep = { stage: RefundStage; when: string; result: string; isCurrent: boolean }

/**
 * Everything about a round that the browser shows, already as text. Dates are written
 * on the server only, because browsers can spell Thai dates differently.
 */
export type RoundOption = {
  id: string
  capacity: number
  seatsLeft: number
  weekday: string
  dayOfMonth: string
  day: string
  /** Read out after the weekday and date, which are all a small button has room for. */
  labelRest: string
  /** Half a day or a full day. */
  length: string
  time: string
  refundSteps: readonly RefundStep[]
}

export function toRoundOptions(
  rounds: readonly Round[],
  locale: Locale,
  now: Date,
  t: WorkshopText,
): RoundOption[] {
  return rounds.map(({ id, capacity, seatsTaken, startsAt, endsAt }) => {
    const weekday = formatWeekday(startsAt, locale)
    const day = formatDay(startsAt, locale)
    const isHalfDay = endsAt.getTime() - startsAt.getTime() <= LONGEST_HALF_DAY_MS
    const dayOfMonth = day.split(' ')[0] ?? day

    return {
      id,
      capacity,
      seatsLeft: Math.max(0, capacity - seatsTaken),
      weekday,
      dayOfMonth,
      day: `${weekday} ${day}`,
      labelRest: formatRoundStart(startsAt, locale).slice(`${weekday} ${dayOfMonth} `.length),
      length: isHalfDay ? t('halfDay') : t('fullDay'),
      time: t('timeRange', { start: formatTime(startsAt), end: formatTime(endsAt) }),
      refundSteps: getRefundSteps(startsAt, locale, now, t),
    }
  })
}

export function getRefundSteps(
  startsAt: Date,
  locale: Locale,
  now: Date,
  t: WorkshopText,
): RefundStep[] {
  const { lastFull, firstHalf, lastHalf, firstNone } = getRefundDates(startsAt)
  const current = getRefundStage(startsAt, now)
  const steps = [
    {
      stage: 'full',
      when: t('refundUntil', { date: formatDay(lastFull, locale) }),
      result: t('refundFull'),
    },
    {
      stage: 'half',
      when: t('refundBetween', formatDayRange(firstHalf, lastHalf, locale)),
      result: t('refundHalf'),
    },
    {
      stage: 'none',
      when: t('refundFrom', { date: formatDay(firstNone, locale) }),
      result: t('refundNone'),
    },
  ] as const

  return steps.map((step) => ({ ...step, isCurrent: step.stage === current }))
}
