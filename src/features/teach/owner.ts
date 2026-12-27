import { eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { houses, user } from '@/db/schema'

/**
 * The account that would become the teacher. Emails are not verified yet, so whoever runs this
 * has to check that the account really belongs to the teacher.
 */
export async function findTeacher(email: string) {
  const [teacher] = await db
    .select({
      id: user.id,
      name: user.name,
      lastName: user.lastName,
      phone: user.phone,
      createdAt: user.createdAt,
      houseSlug: houses.slug,
    })
    .from(user)
    .leftJoin(houses, eq(houses.ownerId, user.id))
    .where(eq(user.email, email.trim().toLowerCase()))
  if (!teacher) throw new Error('No account has this email. Sign up in the app first.')
  return teacher
}

/** Makes an existing account the teacher of a house, in place of any earlier one. */
export async function setHouseOwner(houseSlug: string, email: string): Promise<void> {
  const teacher = await findTeacher(email)
  if (teacher.houseSlug && teacher.houseSlug !== houseSlug) {
    throw new Error(`This person already teaches at ${teacher.houseSlug}.`)
  }

  const saved = await db
    .update(houses)
    .set({ ownerId: teacher.id })
    .where(eq(houses.slug, houseSlug))
    .returning({ id: houses.id })
  if (saved.length === 0) throw new Error(`There is no house called ${houseSlug}.`)
}
