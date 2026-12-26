import { headers } from 'next/headers'
import { cache } from 'react'
import { describeError } from '@/lib/describe-error'
import { auth } from './auth'

/**
 * Runs once per request, however many components ask.
 * If the session can't be read, the visitor is treated as logged out.
 */
export const getSession = cache(async () => {
  const requestHeaders = await headers()

  try {
    return await auth.api.getSession({
      headers: requestHeaders,
      // SessionRefresh renews it. Renewing here would leave the cookie behind.
      query: { disableRefresh: true },
    })
  } catch (error) {
    console.error('Could not read the session', describeError(error))
    return null
  }
})
