import { randomBytes } from 'node:crypto'
import { and, asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db/client'
import { classProposals, houses, workshops } from '@/db/schema'
import { readyClassSchema, type ReadyClass } from '@/features/teach/classes/class-form'
import type { Locale } from '@/i18n/routing'

const REASON_MAX = 500
const MAX_SHOWN = 50
const SLUG_MAX = 60

const seen = { id: z.uuid(), revision: z.uuid() }

export const decisionSchema = z.discriminatedUnion('decision', [
  z.object({ ...seen, decision: z.literal('approve') }),
  z.object({
    ...seen,
    decision: z.literal('return'),
    reason: z.string().trim().min(1).max(REASON_MAX),
  }),
])

export type Decision = z.output<typeof decisionSchema>

/** Classes waiting to be checked, the longest wait first. */
export async function getWaitingClasses(locale: Locale) {
  const waiting = await db
    .select({
      id: classProposals.id,
      revision: classProposals.revision,
      content: classProposals.content,
      house: locale === 'th' ? houses.nameTh : houses.nameEn,
      openSlug: workshops.slug,
    })
    .from(classProposals)
    .innerJoin(houses, eq(houses.id, classProposals.houseId))
    .leftJoin(workshops, eq(workshops.id, classProposals.id))
    .where(eq(classProposals.status, 'waiting'))
    .orderBy(asc(classProposals.updatedAt))
    .limit(MAX_SHOWN)

  return waiting.flatMap(({ content, ...rest }) => {
    const ready = readyClassSchema.safeParse(content)
    return ready.success ? [{ ...rest, ready: ready.data }] : []
  })
}

export type WaitingClass = Awaited<ReturnType<typeof getWaitingClasses>>[number]

/** False when it is no longer what the admin saw: changed, taken back or already decided. */
export async function decideClass(decision: Decision): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [proposal] = await tx
      .select()
      .from(classProposals)
      .where(
        and(
          eq(classProposals.id, decision.id),
          eq(classProposals.revision, decision.revision),
          eq(classProposals.status, 'waiting'),
        ),
      )
      .for('update')
    if (!proposal) return false

    if (decision.decision === 'return') {
      await tx
        .update(classProposals)
        .set({ status: 'returned', reason: decision.reason })
        .where(eq(classProposals.id, proposal.id))
      return true
    }

    const ready = readyClassSchema.parse(proposal.content)
    await tx
      .insert(workshops)
      .values({ ...ready, id: proposal.id, houseId: proposal.houseId, slug: getSlug(ready) })
      // The address of an open class never changes, so links to it keep working.
      .onConflictDoUpdate({ target: workshops.id, set: ready })
    await tx.delete(classProposals).where(eq(classProposals.id, proposal.id))
    return true
  })
}

/** Readable where there is an English name, and always different. */
export function getSlug({ titleEn, craft }: Pick<ReadyClass, 'titleEn' | 'craft'>): string {
  const words = titleEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, SLUG_MAX)
    .replace(/^-+|-+$/g, '')
  return `${words || craft}-${randomBytes(3).toString('hex')}`
}
