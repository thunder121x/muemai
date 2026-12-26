import Stripe from 'stripe'
import { env } from '@/env'

const TIMEOUT_MS = 10_000

function createStripe(key: string) {
  const standIn = env.STRIPE_API_URL ? new URL(env.STRIPE_API_URL) : undefined
  return new Stripe(key, {
    timeout: TIMEOUT_MS,
    telemetry: false,
    ...(standIn && { protocol: 'http', host: standIn.hostname, port: standIn.port }),
  })
}

/** Null until the keys are set. Everything except paying works without them. */
export const stripe = env.STRIPE_SECRET_KEY ? createStripe(env.STRIPE_SECRET_KEY) : null

export function requireStripe(): Stripe {
  if (!stripe) throw new Error('STRIPE_SECRET_KEY is not set')
  return stripe
}
