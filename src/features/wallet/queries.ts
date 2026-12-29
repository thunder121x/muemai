import { desc, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookings, walletEntries, workshopRounds, workshops } from '@/db/schema'
import type { Locale } from '@/i18n/routing'

export const MAX_ENTRIES = 30

/** The latest money in and out, with the class it was for. */
export async function getWalletEntries(userId: string, locale: Locale) {
  return db
    .select({
      id: walletEntries.id,
      kind: walletEntries.kind,
      amountSatang: walletEntries.amountSatang,
      createdAt: walletEntries.createdAt,
      craft: workshops.craft,
      title: locale === 'th' ? workshops.titleTh : workshops.titleEn,
    })
    .from(walletEntries)
    .leftJoin(bookings, eq(bookings.id, walletEntries.bookingId))
    .leftJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .leftJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .where(eq(walletEntries.userId, userId))
    .orderBy(desc(walletEntries.createdAt), desc(walletEntries.id))
    .limit(MAX_ENTRIES)
}

export type WalletEntry = Awaited<ReturnType<typeof getWalletEntries>>[number]
