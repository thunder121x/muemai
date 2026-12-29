import { eq, sum } from 'drizzle-orm'
import { db } from '@/db/client'
import { walletEntries } from '@/db/schema'
import type { Transaction } from '@/features/booking/seats'

/** Before spending, lock the person first: `lockPerson` keeps other payments waiting. */
export async function getBalance(userId: string, tx: Transaction | typeof db = db) {
  const [found] = await tx
    .select({ satang: sum(walletEntries.amountSatang).mapWith(Number) })
    .from(walletEntries)
    .where(eq(walletEntries.userId, userId))
  return found?.satang ?? 0
}

type BookingEntry = { userId: string; bookingId: string; amountSatang: number; now: Date }

export const addPayment = (tx: Transaction, { amountSatang, now, ...entry }: BookingEntry) =>
  tx
    .insert(walletEntries)
    .values({ ...entry, kind: 'payment', amountSatang: -amountSatang, createdAt: now })

/** The database refuses a second refund for the same booking. */
export const addRefund = (tx: Transaction, { now, ...entry }: BookingEntry) =>
  tx.insert(walletEntries).values({ ...entry, kind: 'refund', createdAt: now })
