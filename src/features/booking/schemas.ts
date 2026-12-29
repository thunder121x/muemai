import { z } from 'zod'
import { personName, phoneNumber, type FieldErrorKey } from '@/features/auth/schemas'

/** Far above any real class. The free seats set the actual limit. */
const MAX_PEOPLE = 50
export const MAX_NOTE = 500

const tooLong: FieldErrorKey = 'tooLong'

export const bookingIdSchema = z.uuid()
export const noteSchema = z.string().trim().max(MAX_NOTE, tooLong)

export const holdSchema = z.object({
  roundId: z.uuid(),
  people: z.number().int().min(1).max(MAX_PEOPLE),
})

/** The same choice in a web address, where numbers arrive as text. */
export const choiceSchema = z.object({
  round: z.uuid(),
  people: z.coerce.number().int().min(1).max(MAX_PEOPLE),
})

export const guestsSchema = z.object({
  guests: z
    .array(z.object({ name: personName, phone: z.union([z.literal(''), phoneNumber]).optional() }))
    .max(MAX_PEOPLE),
  note: noteSchema,
})

export type GuestsInput = z.input<typeof guestsSchema>
export type GuestsValues = z.output<typeof guestsSchema>
