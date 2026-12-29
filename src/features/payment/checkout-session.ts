import { env } from '@/env'
import { HOLD_MS } from '@/features/booking/hold'
import { getPathname } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { requireStripe } from '@/lib/stripe'

/** Stripe needs at least 30 minutes. The extra one covers the time the request takes. */
const PAYMENT_MS = 31 * 60_000

/** When a payment page that is opened now closes, in whole seconds as Stripe counts. */
export const getPaymentEnd = (now: Date) =>
  new Date(Math.floor((now.getTime() + PAYMENT_MS) / 1000) * 1000)

/**
 * How long a hold lasts once a payment page is opened now: as long as the page, but never
 * longer than opening one at the last moment would give. So one page after another, for a
 * card or for the wallet, can't keep seats from others.
 */
export function getKeptUntil(hold: { createdAt: Date; heldUntil: Date }, now: Date): Date {
  const latest = hold.createdAt.getTime() + HOLD_MS + PAYMENT_MS
  const end = Math.min(getPaymentEnd(now).getTime(), latest)
  return new Date(Math.max(hold.heldUntil.getTime(), end))
}

type SessionRequest = {
  locale: Locale
  email: string
  /** Says what the payment is for when Stripe tells us about it. */
  metadata: { bookingId: string } | { topUpId: string }
  item: { name: string; description?: string; satang: number; quantity: number }
  successPath: string
  cancelPath: string
  now: Date
}

/** Opens a payment page at Stripe. */
export async function createCheckoutSession(request: SessionRequest) {
  const { locale, email, metadata, item, successPath, cancelPath, now } = request
  const getUrl = (href: string) => new URL(getPathname({ href, locale }), env.BETTER_AUTH_URL).href

  const session = await requireStripe().checkout.sessions.create({
    mode: 'payment',
    locale,
    customer_email: email,
    client_reference_id: Object.values(metadata)[0],
    metadata,
    line_items: [
      {
        quantity: item.quantity,
        price_data: {
          currency: 'thb',
          unit_amount: item.satang,
          product_data: { name: item.name, description: item.description },
        },
      },
    ],
    // Both tell us right away whether the payment worked, so seats never wait for days.
    allowed_payment_method_types: ['card', 'promptpay'],
    adaptive_pricing: { enabled: false },
    expires_at: getPaymentEnd(now).getTime() / 1000,
    success_url: getUrl(successPath),
    cancel_url: getUrl(cancelPath),
  })
  if (!session.url) throw new Error('Stripe did not return a payment page')
  return { id: session.id, url: session.url }
}
