import { and, asc, eq, gt, lt } from 'drizzle-orm'
import { db } from '@/db/client'
import { bookingGuests, bookings, houses, user, workshopRounds, workshops } from '@/db/schema'
import { isRoundOn, seatsTaken } from '@/features/booking/seats'
import type { Locale } from '@/i18n/routing'
import { getOldestEnd, isCheckInOpen } from './check-in-window'
import { wasColorGiven } from './class-over'

const DAYS_AHEAD_MS = 14 * 86_400_000

/** The house this person teaches at, or null for everyone who is not a teacher. */
export async function getOwnHouse(userId: string, locale: Locale) {
  const [house] = await db
    .select({
      id: houses.id,
      slug: houses.slug,
      name: locale === 'th' ? houses.nameTh : houses.nameEn,
      district: locale === 'th' ? houses.districtTh : houses.districtEn,
      province: locale === 'th' ? houses.provinceTh : houses.provinceEn,
    })
    .from(houses)
    .where(eq(houses.ownerId, userId))
  return house ?? null
}

/** Classes from the last 7 days that had people, and all of the next 14 days. */
export async function getTeachingRounds(houseId: string, locale: Locale, now = new Date()) {
  const rounds = await db
    .select({
      id: workshopRounds.id,
      title: locale === 'th' ? workshops.titleTh : workshops.titleEn,
      craft: workshops.craft,
      startsAt: workshopRounds.startsAt,
      endsAt: workshopRounds.endsAt,
      finishedAt: workshopRounds.finishedAt,
      capacity: workshopRounds.capacity,
      people: seatsTaken,
    })
    .from(workshopRounds)
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .leftJoin(
      bookings,
      and(eq(bookings.roundId, workshopRounds.id), eq(bookings.status, 'confirmed')),
    )
    .where(
      and(
        eq(workshops.houseId, houseId),
        isRoundOn,
        gt(workshopRounds.endsAt, getOldestEnd(now)),
        lt(workshopRounds.startsAt, new Date(now.getTime() + DAYS_AHEAD_MS)),
      ),
    )
    .groupBy(workshopRounds.id, workshops.id)
    .orderBy(asc(workshopRounds.startsAt))
  return rounds.filter(({ endsAt, people }) => endsAt > now || people > 0)
}

export type TeachingRound = Awaited<ReturnType<typeof getTeachingRounds>>[number]

type AttendanceRequest = { roundId: string; userId: string; locale: Locale; now?: Date }

/**
 * Who comes to one class, with phone numbers. Null for anyone but the teacher, and once the
 * class is a week old, because the contact details are no longer needed.
 */
export async function getAttendance({
  roundId,
  userId,
  locale,
  now = new Date(),
}: AttendanceRequest) {
  const [round] = await db
    .select({
      id: workshopRounds.id,
      title: locale === 'th' ? workshops.titleTh : workshops.titleEn,
      craft: workshops.craft,
      startsAt: workshopRounds.startsAt,
      endsAt: workshopRounds.endsAt,
      finishedAt: workshopRounds.finishedAt,
    })
    .from(workshopRounds)
    .innerJoin(workshops, eq(workshops.id, workshopRounds.workshopId))
    .innerJoin(houses, eq(houses.id, workshops.houseId))
    .where(
      and(
        eq(workshopRounds.id, roundId),
        eq(houses.ownerId, userId),
        isRoundOn,
        gt(workshopRounds.endsAt, getOldestEnd(now)),
      ),
    )
  if (!round) return null

  const isComing = and(eq(bookings.roundId, roundId), eq(bookings.status, 'confirmed'))
  const [booked, guests] = await Promise.all([
    db
      .select({
        id: bookings.id,
        people: bookings.people,
        note: bookings.noteToTeacher,
        checkedInAt: bookings.checkedInAt,
        name: user.name,
        lastName: user.lastName,
        phone: user.phone,
      })
      .from(bookings)
      .innerJoin(user, eq(user.id, bookings.userId))
      .where(isComing)
      .orderBy(asc(bookings.createdAt)),
    db
      .select({
        bookingId: bookingGuests.bookingId,
        position: bookingGuests.position,
        name: bookingGuests.name,
        phone: bookingGuests.phone,
        checkedInAt: bookingGuests.checkedInAt,
      })
      .from(bookingGuests)
      .innerJoin(bookings, eq(bookings.id, bookingGuests.bookingId))
      .where(isComing)
      .orderBy(asc(bookingGuests.position)),
  ])

  return {
    ...round,
    isOpen: isCheckInOpen(round, now),
    isColorGiven: wasColorGiven(round, now),
    canFinish: round.startsAt <= now && !wasColorGiven(round, now),
    bookings: booked.map(({ checkedInAt, lastName, ...booking }) => ({
      ...booking,
      fullName: `${booking.name} ${lastName}`,
      isPresent: checkedInAt !== null,
      guests: guests
        .filter(({ bookingId }) => bookingId === booking.id)
        .map(({ position, name, phone, checkedInAt: guestCheckedInAt }) => ({
          position,
          name,
          phone,
          isPresent: guestCheckedInAt !== null,
        })),
    })),
  }
}

export type Attendance = NonNullable<Awaited<ReturnType<typeof getAttendance>>>

/** Everyone who is coming, guests included, and how many of them are here. */
export function countPresent({ bookings }: Pick<Attendance, 'bookings'>) {
  const everyone = bookings.flatMap(({ isPresent, guests }) => [{ isPresent }, ...guests])
  return { present: everyone.filter(({ isPresent }) => isPresent).length, total: everyone.length }
}
