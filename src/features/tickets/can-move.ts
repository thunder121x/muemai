import { getRefundStage } from '@/features/workshops/refund'

/** Once for each booking, and only while cancelling would still give everything back. */
export const canMove = (
  { movedAt, startsAt }: { movedAt: Date | null; startsAt: Date },
  now: Date,
): boolean => !movedAt && getRefundStage(startsAt, now) === 'full'
