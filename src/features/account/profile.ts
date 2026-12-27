import { eq } from 'drizzle-orm'

import { db } from '@/db/client'
import { user } from '@/db/schema'
import type { Profile } from './schemas'

export async function getProfile(userId: string) {
  const [profile] = await db
    .select({
      firstName: user.name,
      lastName: user.lastName,
      phone: user.phone,
      email: user.email,
    })
    .from(user)
    .where(eq(user.id, userId))
  if (!profile) throw new Error('A logged in person has no account')
  return profile
}

export async function saveProfile(
  userId: string,
  { firstName, lastName, phone }: Profile,
): Promise<void> {
  await db
    .update(user)
    .set({ name: firstName, lastName, phone, updatedAt: new Date() })
    .where(eq(user.id, userId))
}
