import { z } from 'zod'
import { GROUP_SIZE } from '../classes/class-form'

const REASON_MAX = 500

const capacity = z.coerce.number().int().min(GROUP_SIZE.min).max(GROUP_SIZE.max)
const roundId = z.uuid()

export const openRoundSchema = z
  .object({
    workshopId: z.uuid(),
    /** As the date and time fields give them. Always Thai time. */
    date: z.iso.date(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    capacity,
  })
  .transform(({ date, time, ...rest }) => ({
    ...rest,
    startsAt: new Date(`${date}T${time}:00+07:00`),
  }))

export const changeSeatsSchema = z.object({ roundId, capacity })

export const cancelRoundSchema = z.object({
  roundId,
  reason: z.string().trim().max(REASON_MAX),
})
