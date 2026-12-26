import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { MessageScreen } from '@/components/layout/message-screen'
import { getSession } from '@/features/auth/session'
import { CheckoutScreen } from '@/features/booking/checkout-screen'
import { getBooking } from '@/features/booking/queries'
import { bookingIdSchema } from '@/features/booking/schemas'
import { Link, redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

type CheckoutPageProps = { params: Promise<{ id: string }> }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('checkout')
  return { title: t('title'), robots: { index: false } }
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const id = bookingIdSchema.safeParse((await params).id)
  if (!id.success) notFound()

  const [locale, session, t] = await Promise.all([
    getLocale(),
    getSession(),
    getTranslations('checkout'),
  ])
  if (!session) return redirect({ href: withNext('/login', `/checkout/${id.data}`), locale })

  const now = new Date()
  const booking = await getBooking(id.data, session.user.id, locale, now)
  if (!booking) notFound()
  if (booking.isHeld) return <CheckoutScreen booking={booking} now={now} />

  return (
    <MessageScreen
      art="/brand/art/hand-clean.png"
      title={t('expiredTitle')}
      body={t('expiredBody')}
      action={
        <Link href={`/workshops/${booking.workshop.slug}`} className="mm-btn">
          {t('back')}
        </Link>
      }
    />
  )
}
