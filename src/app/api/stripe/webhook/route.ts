import { revalidatePath } from 'next/cache'
import type Stripe from 'stripe'
import { env } from '@/env'
import { reopenRefund, settlePayment } from '@/features/payment/settle-payment'
import { describeError } from '@/lib/describe-error'
import { stripe } from '@/lib/stripe'

/** Stripe calls this after a payment, even when the visitor closed the page. */
export async function POST(request: Request): Promise<Response> {
  const secret = env.STRIPE_WEBHOOK_SECRET
  if (!stripe || !secret) return new Response('Payments are not set up', { status: 503 })

  let event: Stripe.Event
  try {
    // The signature covers the exact text, so it is read before anything else.
    const signature = request.headers.get('stripe-signature') ?? ''
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret)
  } catch {
    return new Response('Invalid signature', { status: 400 })
  }

  try {
    await handleEvent(event)
    return new Response(null, { status: 200 })
  } catch (error) {
    console.error(`Could not handle ${event.type}`, describeError(error))
    // Stripe sends the event again after an error.
    return new Response('Try again', { status: 500 })
  }
}

async function handleEvent(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      await settlePayment(event.data.object.id)
      return revalidatePath('/', 'layout')
    case 'refund.failed': {
      const payment = event.data.object.payment_intent
      const id = typeof payment === 'string' ? payment : payment?.id
      if (id) await reopenRefund(id)
    }
  }
}
