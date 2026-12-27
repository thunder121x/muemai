import { eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { admins } from '@/db/schema'

export async function getIsAdmin(userId: string): Promise<boolean> {
  return (await db.$count(admins, eq(admins.userId, userId))) === 1
}

export async function addAdmin(userId: string): Promise<void> {
  await db.insert(admins).values({ userId }).onConflictDoNothing()
}
