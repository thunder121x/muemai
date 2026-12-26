import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { MessageScreen } from '@/components/layout/message-screen'
import { getSession } from '@/features/auth/session'
import { BookedScreen } from '@/features/booking/booked-screen'
import { CheckoutScreen } from '@/features/booking/checkout-screen'
import type { BookingDetail } from '@/features/booking/queries'
import { bookingIdSchema } from '@/features/booking/schemas'
import { loadBooking } from '@/features/payment/load-booking'
import { Link, redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

type CheckoutPageProps = { params: Promise<{ id: string }> }

type View = 'booked' | 'held' | 'refunded' | 'expired'

function getView({ status, isHeld, paidAt }: BookingDetail): View {
  if (status === 'confirmed') return 'booked'
  if (isHeld) return 'held'
  return paidAt ? 'refunded' : 'expired'
}

async function findBooking(params: CheckoutPageProps['params']) {
  const id = bookingIdSchema.safeParse((await params).id)
  if (!id.success) notFound()

  const [locale, session] = await Promise.all([getLocale(), getSession()])
  if (!session) return redirect({ href: withNext('/login', `/checkout/${id.data}`), locale })

  const booking = await loadBooking(id.data, session.user.id, locale)
  if (!booking) notFound()
  return booking
}

export async function generateMetadata({ params }: CheckoutPageProps): Promise<Metadata> {
  const [booking, t] = await Promise.all([findBooking(params), getTranslations()])
  const title = {
    booked: () => t('booked.title'),
    held: () => t('checkout.title'),
    refunded: () => t('checkout.refundedTitle'),
    expired: () => t('checkout.expiredTitle'),
  }[getView(booking)]()
  return { title, robots: { index: false } }
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const [booking, t] = await Promise.all([findBooking(params), getTranslations('checkout')])
  const view = getView(booking)
  if (view === 'booked') return <BookedScreen booking={booking} />
  if (view === 'held') return <CheckoutScreen booking={booking} now={new Date()} />

  const isRefunded = view === 'refunded'
  // Opening this page also tries a refund again if Stripe could not be reached before.
  const refundBody = booking.refundedAt ? t('refundedBody') : t('refundPendingBody')
  return (
    <MessageScreen
      art="/brand/art/hand-clean.png"
      title={isRefunded ? t('refundedTitle') : t('expiredTitle')}
      body={isRefunded ? refundBody : t('expiredBody')}
      action={
        <Link href={`/workshops/${booking.workshop.slug}`} className="mm-btn">
          {t('back')}
        </Link>
      }
    />
  )
}
