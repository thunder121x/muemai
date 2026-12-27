import { getLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { getSession } from '@/features/auth/session'
import type { BookingDetail } from '@/features/booking/queries'
import { bookingIdSchema } from '@/features/booking/schemas'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { loadBooking } from './load-booking'

/** For pages about one booking: only the person who booked gets past this. */
export async function findOwnBooking(
  bookingId: string,
  getPath: (id: string) => string,
): Promise<BookingDetail> {
  const id = bookingIdSchema.safeParse(bookingId)
  if (!id.success) notFound()

  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return redirect({ href: withNext('/login', getPath(id.data)), locale })

  const booking = await loadBooking(id.data, session.user.id, locale)
  if (!booking) notFound()
  return booking
}
