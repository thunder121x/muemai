import { z } from 'zod'
import { personName, phoneNumber } from '@/features/auth/schemas'

export const profileSchema = z.object({
  firstName: personName,
  lastName: personName,
  phone: phoneNumber,
})

export type Profile = z.output<typeof profileSchema>
