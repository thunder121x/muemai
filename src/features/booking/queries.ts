import { and, asc, eq } from 'drizzle-orm'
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
      startsAt: workshopRounds.startsAt,
      booker: { name: user.name, lastName: user.lastName, email: user.email, phone: user.phone },
      workshop: {
        slug: workshops.slug,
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

  return { ...booking, guests, isHeld: booking.status === 'held' && booking.heldUntil > now }
}

export type BookingDetail = NonNullable<Awaited<ReturnType<typeof getBooking>>>
