import { and, desc, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { classProposals, workshops } from '@/db/schema'
import type { Locale } from '@/i18n/routing'
import { toClassForm } from './class-form'

export type ProposalStatus = (typeof classProposals.$inferSelect)['status']

/** Every class of a house: what still needs work first, then the open ones. */
export async function getOwnClasses(houseId: string, locale: Locale) {
  const [proposals, open] = await Promise.all([
    db
      .select()
      .from(classProposals)
      .where(eq(classProposals.houseId, houseId))
      .orderBy(desc(classProposals.updatedAt)),
    db
      .select()
      .from(workshops)
      .where(eq(workshops.houseId, houseId))
      .orderBy(desc(workshops.createdAt)),
  ])
  const openIds = new Set(open.map(({ id }) => id))
  const changedIds = new Set(proposals.map(({ id }) => id))

  return [
    ...proposals.map(({ id, status, reason, content }) => ({
      id,
      title: (locale === 'en' && content.titleEn) || content.title,
      photo: content.photo,
      isOpen: openIds.has(id),
      status: status as ProposalStatus | null,
      reason,
    })),
    ...open
      .filter(({ id }) => !changedIds.has(id))
      .map(({ id, titleTh, titleEn, imagePath }) => ({
        id,
        title: locale === 'en' ? titleEn : titleTh,
        photo: imagePath,
        isOpen: true,
        status: null,
        reason: null,
      })),
  ]
}

export type OwnClass = Awaited<ReturnType<typeof getOwnClasses>>[number]

/** One class as its teacher last left it, or null if it is not theirs. */
export async function getOwnClass(houseId: string, id: string) {
  const [[proposal], [open]] = await Promise.all([
    db
      .select()
      .from(classProposals)
      .where(and(eq(classProposals.id, id), eq(classProposals.houseId, houseId))),
    db
      .select()
      .from(workshops)
      .where(and(eq(workshops.id, id), eq(workshops.houseId, houseId))),
  ])
  if (!proposal && !open) return null

  return {
    form: proposal?.content ?? toClassForm(open!),
    isOpen: open !== undefined,
    status: proposal?.status ?? null,
    reason: proposal?.reason ?? null,
  }
}
