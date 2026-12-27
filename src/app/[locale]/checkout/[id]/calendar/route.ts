import { hasLocale } from 'next-intl'
import { getSession } from '@/features/auth/session'
import { buildCalendar } from '@/features/booking/calendar'
import { getPlace } from '@/features/booking/place'
import { getBooking } from '@/features/booking/queries'
import { bookingIdSchema } from '@/features/booking/schemas'
import { routing } from '@/i18n/routing'

type CalendarContext = { params: Promise<{ locale: string; id: string }> }

const notFound = () => new Response('Not found', { status: 404 })

/** The class as a calendar file, only for the person who booked it. */
export async function GET(_request: Request, { params }: CalendarContext): Promise<Response> {
  const { locale, id } = await params
  const bookingId = bookingIdSchema.safeParse(id)
  if (!hasLocale(routing.locales, locale) || !bookingId.success) return notFound()

  const session = await getSession()
  const booking = session && (await getBooking(bookingId.data, session.user.id, locale))
  if (booking?.status !== 'confirmed' || booking.isClassCancelled) return notFound()

  const { workshop, startsAt, endsAt } = booking
  const file = buildCalendar({
    id: booking.id,
    title: workshop.title,
    location: getPlace(workshop),
    startsAt,
    endsAt,
    now: new Date(),
  })
  return new Response(file, {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'attachment; filename="muemai.ics"',
      'cache-control': 'private, no-store',
    },
  })
}
