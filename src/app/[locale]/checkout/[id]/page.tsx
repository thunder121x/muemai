import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { MessageScreen } from '@/components/layout/message-screen'
import { getSession } from '@/features/auth/session'
import { BookedScreen } from '@/features/booking/booked-screen'
import { CheckoutScreen } from '@/features/booking/checkout-screen'
import type { BookingDetail } from '@/features/booking/queries'
import { findOwnBooking } from '@/features/payment/find-booking'
import { CancelledScreen } from '@/features/tickets/cancelled-screen'
import { ClassCancelledScreen } from '@/features/tickets/class-cancelled-screen'
import { getBalance } from '@/features/wallet/entries'
import { settleOwnTopUps } from '@/features/wallet/settle-top-up'
import { Link } from '@/i18n/navigation'

type CheckoutPageProps = {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, unknown>>
}

type View = 'classCancelled' | 'booked' | 'cancelled' | 'held' | 'refunded' | 'expired'

function getView({ status, isHeld, paidAt, isClassCancelled }: BookingDetail): View {
  if (isClassCancelled) return 'classCancelled'
  if (status === 'confirmed') return 'booked'
  if (status === 'cancelled') return 'cancelled'
  if (isHeld) return 'held'
  return paidAt ? 'refunded' : 'expired'
}

const findBooking = async (params: CheckoutPageProps['params']) =>
  findOwnBooking((await params).id, (id) => `/checkout/${id}`)

async function getOwnBalance() {
  const session = await getSession()
  if (!session) return 0
  await settleOwnTopUps(session.user.id)
  return getBalance(session.user.id)
}

export async function generateMetadata({
  params,
}: Pick<CheckoutPageProps, 'params'>): Promise<Metadata> {
  const [booking, t] = await Promise.all([findBooking(params), getTranslations()])
  const title = {
    classCancelled: () => t('tickets.classCancelled'),
    booked: () => t('booked.title'),
    cancelled: () => t('cancel.doneTitle'),
    held: () => t('checkout.title'),
    refunded: () => t('checkout.refundedTitle'),
    expired: () => t('checkout.expiredTitle'),
  }[getView(booking)]()
  return { title, robots: { index: false } }
}

export default async function CheckoutPage({ params, searchParams }: CheckoutPageProps) {
  const [booking, t] = await Promise.all([findBooking(params), getTranslations('checkout')])
  const view = getView(booking)
  if (view === 'classCancelled') return <ClassCancelledScreen booking={booking} />
  if (view === 'booked') return <BookedScreen booking={booking} />
  if (view === 'cancelled') return <CancelledScreen booking={booking} />
  if (view === 'held') {
    return (
      <CheckoutScreen
        booking={booking}
        now={new Date()}
        balanceSatang={await getOwnBalance()}
        isWalletFirst={(await searchParams).pay === 'wallet'}
      />
    )
  }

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
