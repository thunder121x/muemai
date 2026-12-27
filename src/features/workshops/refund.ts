import { getBangkokDay } from '@/lib/format'

const DAY_MS = 86_400_000
/** Counted in Bangkok calendar days before the class. */
const FULL_REFUND_DAYS = 7
const HALF_REFUND_DAYS = 3

export type RefundStage = 'full' | 'half' | 'none'

export function getRefundStage(startsAt: Date, now: Date): RefundStage {
  const daysLeft = getBangkokDay(startsAt) - getBangkokDay(now)

  if (daysLeft >= FULL_REFUND_DAYS) return 'full'
  if (daysLeft >= HALF_REFUND_DAYS) return 'half'
  return 'none'
}

/** What is given back of a payment. Half of an odd amount is rounded up. */
export function getRefundSatang(paidSatang: number, startsAt: Date, now: Date): number {
  const stage = getRefundStage(startsAt, now)
  if (stage === 'full') return paidSatang
  return stage === 'half' ? Math.ceil(paidSatang / 2) : 0
}

/** The first and last day of each stage, to show before booking. */
export function getRefundDates(startsAt: Date) {
  const daysBefore = (days: number) => new Date(startsAt.getTime() - days * DAY_MS)

  return {
    lastFull: daysBefore(FULL_REFUND_DAYS),
    firstHalf: daysBefore(FULL_REFUND_DAYS - 1),
    lastHalf: daysBefore(HALF_REFUND_DAYS),
    firstNone: daysBefore(HALF_REFUND_DAYS - 1),
  }
}
