import { and, asc, eq, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookingGuests, bookings, houses, user, workshopRounds, workshops } from '@/db/schema'
import type { Locale } from '@/i18n/routing'

/** One booking, or null if it does not exist or belongs to someone else. */
export async function getBooking(id: string, userId: string, locale: Locale, now = new Date()) {
  const isThai = locale === 'th'

  const [booking] = await db
    .select({
      id: bookings.id,
      status: bookings.status,
      people: bookings.people,
      priceSatang: bookings.priceSatang,
      heldUntil: bookings.heldUntil,
      noteToTeacher: bookings.noteToTeacher,
      checkoutSessionId: bookings.checkoutSessionId,
      paidAt: bookings.paidAt,
      refundedAt: bookings.refundedAt,
      refundSatang: bookings.refundSatang,
      isPaidFromWallet: bookings.isPaidFromWallet,
      isRefundToWallet: bookings.isRefundToWallet,
      paidByUserId: bookings.paidByUserId,
      /** The teacher called it off, unless this person had already cancelled. */
      isClassCancelled: sql<boolean>`${workshopRounds.cancelledAt} is not null and (${bookings.status} <> 'cancelled' or ${bookings.cancelledAt} = ${workshopRounds.cancelledAt})`,
      cancelReason: workshopRounds.cancelReason,
      movedAt: bookings.movedAt,
      hasTransferLink: sql<boolean>`${bookings.transferTokenHash} is not null`,
      roundId: bookings.roundId,
      startsAt: workshopRounds.startsAt,
      endsAt: workshopRounds.endsAt,
      booker: { name: user.name, lastName: user.lastName, email: user.email, phone: user.phone },
      workshop: {
        slug: workshops.slug,
        craft: workshops.craft,
        title: isThai ? workshops.titleTh : workshops.titleEn,
        imagePath: workshops.imagePath,
        house: isThai ? houses.nameTh : houses.nameEn,
        district: isThai ? houses.districtTh : houses.districtEn,
        province: isThai ? houses.provinceTh : houses.provinceEn,
      },
    })
    .from(bookings)
    .innerJoin(user, eq(user.id, bookings.userId))
    .innerJoin(workshopRounds, eq(workshopRounds.id, bookings.roundId))
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .where(and(eq(bookings.id, id), eq(bookings.userId, userId)))
  if (!booking) return null

  const guests = await db
    .select({ name: bookingGuests.name, phone: bookingGuests.phone })
    .from(bookingGuests)
    .where(eq(bookingGuests.bookingId, id))
    .orderBy(asc(bookingGuests.position))

  const { paidByUserId, ...detail } = booking
  return {
    ...detail,
    guests,
    isHeld: booking.status === 'held' && booking.heldUntil > now,
    /** A friend sent this ticket, so any refund goes to them. */
    isPaidByOther: paidByUserId !== null && paidByUserId !== userId,
  }
}

export type BookingDetail = NonNullable<Awaited<ReturnType<typeof getBooking>>>
